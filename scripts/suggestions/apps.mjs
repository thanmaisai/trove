// AI apps, found through the ranking of the most visited websites and through launches on Hacker News.
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BARS, MORE_SITES } from './config.mjs';
import { categoryOf, DAY, daysSince, each, hostOf, isReadable, json, makerOfSite, plain, request, run, summary, text } from './tools.mjs';

/** Enough to choose from, without visiting hundreds of websites. */
const WANTED = 30;
const ABOUT_AI = /\bA\.?I\b|artificial intelligence|\bLLMs?\b|\bGPT|chatbot|language model/i;
const ADULT = /porn|nsfw|\bsex|hentai|nudes?\b|undress|erotic|\badult|girlfriend|boyfriend|uncensored|casino|gambl|\bbet(ting)?\b/i;
/** Popular because other websites load their ads or checks, not because people use them. */
const FOR_ADVERTISERS = /advertis|\bads?\b|programmatic|publishers|moneti[sz]|\bfraud|\bCRM\b|demand gen/i;
const NOT_A_SITE = /domain (is )?for sale|buy this domain|just a moment|attention required|access denied|coming soon/i;
/** Apps that others like to imitate. */
const FAMOUS = /chat-?gpt|openai|claude|gemini|midjourney|copilot|deepseek|perplexity/i;

/** Place of every website, from the list that Tranco publishes each day. */
async function loadRanks() {
  const response = await request('https://tranco-list.eu/top-1m.csv.zip', { signal: AbortSignal.timeout(90_000) });
  if (!response.ok) throw new Error(`The website ranking answered ${response.status}`);
  const folder = await mkdtemp(join(tmpdir(), 'ranks-'));
  try {
    const file = join(folder, 'ranks.zip');
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
    const { stdout } = await run('unzip', ['-p', file], { maxBuffer: 128 * 1024 * 1024 });
    return new Map(stdout.split(/\r?\n/).filter(Boolean).map(line => [line.slice(line.indexOf(',') + 1), parseInt(line, 10)]));
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function loadLaunches() {
  const since = Math.floor((Date.now() - 60 * DAY) / 1000);
  const filters = `points>=${BARS.launchPoints},created_at_i>${since}`;
  const page = await json(`https://hn.algolia.com/api/v1/search_by_date?tags=show_hn&hitsPerPage=200&numericFilters=${encodeURIComponent(filters)}`);
  return (page?.hits ?? []).filter(({ url }) => url && !/github\.com|github\.io|vercel\.app|netlify\.app|ycombinator\.com/.test(url));
}

function readPage(html) {
  const meta = {};
  for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const key = /(?:name|property)\s*=\s*["']?([\w:.-]+)/i.exec(tag)?.[1].toLowerCase();
    const [, , content] = /content\s*=\s*(["'])([\s\S]*?)\1/i.exec(tag) ?? [];
    if (key && content && !meta[key]) meta[key] = plain(content);
  }
  const heading = plain(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]);
  return { heading, description: meta.description || meta['og:description'] || '', site: meta['og:site_name'] || '' };
}

/** The name that a website gives itself, checked against its address because titles are full of slogans. */
function siteName({ site, heading }, host) {
  const label = host.split('.').at(-2);
  const compact = value => value.toLowerCase().replace(/[^a-z0-9]/g, '');
  const parts = [site, ...heading.split(/\s+[-–—|:·•]\s+|:\s+|\s*\|\s*/)].map(part => part.trim());
  const fits = parts.find(part => part && part.length <= 24 && (compact(part).includes(label) || (compact(part).length > 3 && compact(host).startsWith(compact(part)))));
  if (fits && fits !== fits.toLowerCase()) return fits;
  return label[0].toUpperCase() + label.slice(1);
}

/** `isKnown` skips what Trove has, before its website is visited. */
export async function findApps(isKnown) {
  const [ranks, launches] = await Promise.all([loadRanks(), loadLaunches()]);
  const places = new Map();
  for (const { url, points } of launches) places.set(hostOf(url), { url: new URL(url).origin, points });
  for (const [host, rank] of ranks) {
    if (rank > BARS.siteRank) break;
    if (/^[a-z0-9-]+\.ai$/.test(host) || MORE_SITES.includes(host)) places.set(host, { url: `https://${host}`, ...places.get(host), rank });
  }

  const queue = [...places]
    .map(([host, place]) => ({ host, rank: ranks.get(host), ...place }))
    .filter(({ host }) => !ADULT.test(host) && !isKnown({ kind: 'app', name: host.split('.').at(-2), url: `https://${host}` }))
    .sort((a, b) => (b.points ?? 0) - (a.points ?? 0) || a.rank - b.rank);

  const found = [];
  while (queue.length && found.length < WANTED) {
    const visits = await each(queue.splice(0, 24), async ({ host, url, rank, points }) => {
      const page = readPage(await text(url));
      const words = `${page.heading} ${page.description}`;
      const description = summary(page.description);
      if (!isReadable(description) || !ABOUT_AI.test(words.replace(/[\w-]+\.ai\b/gi, '')) || ADULT.test(words) || FOR_ADVERTISERS.test(words) || NOT_A_SITE.test(words)) return null;
      const name = siteName(page, host);
      const maker = makerOfSite(host);
      return {
        key: host,
        maker: maker?.name ?? host,
        official: !!maker,
        host: maker ? null : host,
        score: Math.max(rank ? 7 - Math.log10(rank) : 0, points ? Math.log10(points) : 0),
        signals: [
          ...(rank ? [`Website rank ${rank.toLocaleString('en')} worldwide`] : []),
          ...(points ? [`${points} points on Hacker News`] : []),
        ],
        warnings: [
          ...(rank ? [] : ['Not in the ranking of the million most popular websites yet']),
          ...(!maker && FAMOUS.test(`${name} ${host}`) ? ['Its name is close to a famous app'] : []),
        ],
        tool: { kind: 'app', name, description, url, category: categoryOf(words), tags: [], favicon: null },
      };
    }, 12);
    found.push(...visits.filter(Boolean));
  }
  return found;
}

/** How many days ago somebody registered the website name, or null when nobody says. */
export async function siteAge(host) {
  const events = (await json(`https://rdap.org/domain/${host}`))?.events ?? [];
  const date = events.find(({ eventAction }) => eventAction === 'registration')?.eventDate;
  return date ? daysSince(date) : null;
}
