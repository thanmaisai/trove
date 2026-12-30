// Small helpers for the weekly job. Everything they read comes from strangers, so nothing here is trusted.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { MAKERS } from './config.mjs';

export const run = promisify(execFile);
const AGENT = 'Mozilla/5.0 (compatible; TroveSuggestions/1.0)';
export const DAY = 24 * 60 * 60 * 1000;
export const daysSince = date => (Date.now() - Date.parse(date)) / DAY;

export const request = (url, options = {}) =>
  fetch(url, { signal: AbortSignal.timeout(20_000), ...options, headers: { 'User-Agent': AGENT, ...options.headers } });

/** The JSON behind an address, or null when it cannot be loaded. */
export async function json(url) {
  try {
    const response = await request(url);
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

/** The start of a text file or page, or '' when it cannot be loaded. */
export async function text(url, limit = 400_000) {
  try {
    const response = await request(url);
    if (!response.ok || !response.body) return '';
    const decoder = new TextDecoder();
    let result = '';
    for await (const part of response.body) {
      result += decoder.decode(part, { stream: true });
      if (result.length > limit) break;
    }
    return result;
  } catch {
    return '';
  }
}

/** Asks GitHub through its own command line tool, which brings its sign-in. Null when it fails. */
export async function github(path) {
  try {
    const { stdout } = await run('gh', ['api', path], { maxBuffer: 64 * 1024 * 1024, timeout: 40_000 });
    return JSON.parse(stdout);
  } catch {
    return null;
  }
}

/** Runs a task for every item, a few at a time. A task that fails counts as null. */
export async function each(items, task, size = 8) {
  const results = [];
  const queue = [...[...items].entries()];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        results[next[0]] = await task(next[1]).catch(() => null);
      }
    })
  );
  return results;
}

/** 64960 becomes "65K". */
export const short = number => new Intl.NumberFormat('en', { notation: 'compact' }).format(number);
export const hostOf = url => {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
};
/** "owner/name" in small letters, or '' for anything that is not a GitHub project. */
export const repoOf = url => /github\.com[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/#?]|$)/i.exec(url ?? '')?.[1].toLowerCase() ?? '';

export const makerOfAccount = account => MAKERS.find(maker => maker.github.includes(account.toLowerCase()));
export const makerOfSite = host => MAKERS.find(maker => maker.sites.some(site => host === site || host.endsWith(`.${site}`)));

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', middot: '·' };
const code = number => (number > 0 && number < 0x110000 ? String.fromCodePoint(number) : '');

/** One clean line without emoji or HTML. */
export const plain = value =>
  String(value ?? '')
    .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) =>
      dec ? code(+dec) : hex ? code(parseInt(hex, 16)) : (ENTITIES[name.toLowerCase()] ?? all)
    )
    .replace(/<[^>]*>|[\p{Extended_Pictographic}\p{Cc}\p{Cf}\uFE0F]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** A description for a card: whole sentences up to the limit, or cut after a word. */
export function summary(value, limit = 160) {
  const line = plain(value).replace(/^(#\d+|[\s\-–—:|*#])+/, '');
  if (line.length <= limit) return line;
  const start = line.slice(0, limit);
  const sentence = Math.max(...['. ', '! ', '? '].map(end => start.lastIndexOf(end)));
  return sentence > 40 ? start.slice(0, sentence + 1) : `${start.slice(0, start.lastIndexOf(' ')).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/** Whether a description is there and mostly uses the Latin alphabet. */
export const isReadable = value => {
  const letters = value.match(/\p{L}/gu) ?? [];
  return letters.length >= 15 && letters.filter(letter => /[a-z]/i.test(letter)).length / letters.length > 0.9;
};

const UPPER = new Set(['ai', 'api', 'cli', 'css', 'mcp', 'pdf', 'pr', 'seo', 'sql', 'ui', 'ux', 'aws', 'llm', 'html']);
/** "book-to-skill" becomes "Book to skill". */
export const title = slug =>
  slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word, index) => (UPPER.has(word.toLowerCase()) ? word.toUpperCase() : index ? word : word[0].toUpperCase() + word.slice(1)))
    .join(' ');

/** Categories of the site, by the first words that fit. */
const CATEGORIES = [
  ['Chatbot', /\bAI (chat|assistant|companion)|chatbot/i],
  ['Video Generation', /\bvideos?\b|\bfilm|avatar|animation/i],
  ['Image Generation', /\bimages?\b|\bphotos?\b|\bart\b|picture|illustration/i],
  ['Browser', /\bbrowsers?\b|chrome|playwright|web automation/i],
  ['Development', /\bcod(e|ing|ebase)\b|developer|engineer|\bgit|\bapi\b|\bsdk\b|debug|software|\brepo|deploy|terminal|inference|open models/i],
  ['Design', /design|\bui\b|\bux\b|figma|diagram|\b3d\b/i],
  ['Data', /\bdata|sql|postgres|analytics|spreadsheet|payments?|scrap/i],
  ['Documents', /\bpdf|\bdocx?\b|documents?|slides|presentation/i],
  ['Search', /\bsearch|research|answer engine/i],
  ['Content Creation', /music|\bsongs?\b|voice|audio|speech|podcast|marketing|social media|content/i],
  ['Writing', /writ(e|ing)|copywriting|grammar|humaniz/i],
  ['Learning', /learn|student|tutor|teach|\bstudy/i],
  ['Chatbot', /\bchat|assistant|conversation/i],
  ['Productivity', /meeting|notes?\b|calendar|email|workflow|automat|productiv|agents?\b|\btasks?\b/i],
];
export const categoryOf = words => CATEGORIES.find(([, pattern]) => pattern.test(words))?.[0] ?? 'Other';

const COMMON = new Set(['ai', 'app', 'the', 'labs', 'lab', 'mcp', 'server', 'servers', 'official', 'skill', 'skills', 'com', 'io', 'for', 'by', 'a', 'and', 'agent', 'agents']);
/** The words that tell a name apart, so "Eleven Labs", "ElevenLabs" and "elevenlabs-mcp" are the same. */
const nameKey = name => {
  const words = name.toLowerCase().replace(/([a-z])labs\b/g, '$1').split(/[^a-z0-9]+/);
  return words.filter(word => word && !COMMON.has(word));
};
export function sameName(first, second) {
  const [a, b] = [nameKey(first), nameKey(second)];
  if (!a.length || !b.length) return false;
  if (a.join('') === b.join('')) return true;
  const [few, many] = a.length < b.length ? [a, b] : [b, a];
  // "Claude" and "Anthropic Claude". Common words alone, such as "code", say nothing
  return few.join('').length > 3 && few.every(word => many.includes(word));
}

/** Known makers whose name somebody else uses. Short names are ordinary words too often. */
export const borrowedName = (name, owner) =>
  MAKERS.find(maker => {
    const wanted = maker.name.toLowerCase();
    // These words only say which program a skill or a server works with
    if (['anthropic', 'model context protocol', 'google', 'expo', 'linear', 'resend', 'replicate'].includes(wanted)) return false;
    return maker !== owner && new RegExp(`(^|[^a-z])${wanted}([^a-z]|$)`, 'i').test(name.replace(/[-_]/g, ' '));
  });
