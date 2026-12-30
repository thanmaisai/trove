/**
 * Looks for popular apps, MCP servers and skills, and saves the best ones for the admin to review.
 * Needs the GitHub command line tool and `unzip`. Design: Docs/superpowers/specs/2026-12-30-weekly-suggestions-design.md
 *
 *   node scripts/suggestions/run.mjs            saves the list
 *   node scripts/suggestions/run.mjs --dry-run  prints it instead, and needs no secret key
 */
import { appendFile } from 'node:fs/promises';
import { findApps, siteAge } from './apps.mjs';
import { LIST_SIZE, PER_MAKER } from './config.mjs';
import { findServers, findSetup, findSkills, runsOnInstall } from './projects.mjs';
import { daysSince, each, github, hostOf, repoOf, request, sameName } from './tools.mjs';

const DRY_RUN = process.argv.includes('--dry-run');
const URL_BASE = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || (DRY_RUN && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
if (!URL_BASE || !KEY) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');

async function database(path, options = {}) {
  const response = await request(`${URL_BASE}/rest/v1/${path}`, {
    ...options,
    // Only the older keys are tokens that also go into this header
    headers: { apikey: KEY, ...(KEY.startsWith('eyJ') && { Authorization: `Bearer ${KEY}` }), 'Content-Type': 'application/json', ...options.headers },
  });
  if (!response.ok) throw new Error(`The database answered ${response.status}: ${await response.text()}`);
  return response;
}

/** Every row, because the database hands out 1,000 at a time. */
async function readAll(path) {
  const rows = [];
  for (let size = 1000; size === 1000; ) {
    const page = await (await database(`${path}&order=id&limit=1000&offset=${rows.length}`)).json();
    rows.push(...page);
    size = page.length;
  }
  return rows;
}

const sameAddress = url => (url ?? '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[/#?]+$/, '');

/** Remembers what Trove has and what was reviewed. */
function createMemory(tools, reviewed) {
  const addresses = new Set([...tools, ...reviewed].flatMap(({ url, address }) => [url, address]).filter(Boolean).map(sameAddress));
  const commands = new Set(tools.map(({ command }) => command).filter(Boolean));
  const repos = new Set(tools.filter(({ kind }) => kind === 'mcp').map(({ url }) => repoOf(url)).filter(Boolean));
  const hosts = new Set(tools.filter(({ kind }) => kind === 'app').map(({ url }) => hostOf(url)));
  return ({ kind, name, url, address, command }) =>
    addresses.has(sameAddress(url)) ||
    (!!address && addresses.has(sameAddress(address))) ||
    (!!command && commands.has(command)) ||
    (kind === 'mcp' && repos.has(repoOf(url))) ||
    (kind === 'app' && hosts.has(hostOf(url))) ||
    tools.some(tool => tool.kind === kind && sameName(tool.name, name));
}

/**
 * Takes turns between the kinds, and in each kind between trusted makers and everybody else.
 * So neither the official entries nor the famous ones push the others off the list.
 */
function choose(groups, size) {
  const [chosen, makers] = [[], new Map()];
  const byScore = group => [...group].sort((a, b) => b.score - a.score);
  const queues = [true, false].flatMap(official => groups.map(group => byScore(group.filter(entry => entry.official === official))));
  while (chosen.length < size && queues.some(queue => queue.length)) {
    for (const queue of queues) {
      let next;
      do next = queue.shift();
      while (next && ((makers.get(next.maker) ?? 0) >= PER_MAKER ||
        chosen.some(({ key, tool }) => key === next.key || sameAddress(tool.url) === sameAddress(next.tool.url) ||
          (tool.kind === next.tool.kind && sameName(tool.name, next.tool.name)))));
      if (!next || chosen.length >= size) continue;
      makers.set(next.maker, (makers.get(next.maker) ?? 0) + 1);
      chosen.push(next);
    }
  }
  return chosen;
}

/** The slower checks, only for what made it onto the list. Returns null for a dead link. */
async function inspect({ tool, official, account, host, npm, server, warnings, signals, score }) {
  const [page, owner, age, installs, setup] = await Promise.all([
    request(tool.url).then(response => (response.body?.cancel(), response.status)).catch(() => 0),
    account && github(`users/${account}`),
    host && siteAge(host),
    npm && runsOnInstall(npm),
    tool.kind === 'mcp' ? findSetup(server, tool.author) : {},
  ]);
  if ([0, 404, 410].includes(page) || !tool.url.startsWith('https://')) return null;

  const found = [...warnings];
  if (owner && daysSince(owner.created_at) < 90) found.push(`The GitHub account is only ${Math.round(daysSince(owner.created_at))} days old`);
  if (age !== null && age < 180) found.push(`The website name was registered only ${Math.round(age)} days ago`);
  if (installs) found.push('Runs a script when it is installed');
  return {
    url: tool.url,
    tool: { ...tool, ...setup },
    verdict: found.length ? 'check' : official ? 'official' : 'good',
    signals,
    warnings: found,
    score: Math.round(score * 100) / 100,
  };
}

const [tools, suggestions] = await Promise.all([
  readAll('ai_tools?select=id,kind,name,url,address,command'),
  DRY_RUN ? [] : readAll('tool_suggestions?select=id,url,status'),
]);
const waiting = suggestions.filter(({ status }) => status === 'waiting');
const reviewed = suggestions.filter(({ status }) => status !== 'waiting');
const isKnown = createMemory(tools, reviewed);

const names = ['apps', 'MCP servers', 'skills'];
const results = await Promise.allSettled([findApps(isKnown), findServers(), findSkills()]);
const groups = results.map((result, index) => {
  if (result.status === 'rejected') console.error(`Could not look for ${names[index]}:`, result.reason);
  const fresh = (result.value ?? []).filter(({ tool }) => !isKnown(tool));
  console.log(`${names[index]}: ${fresh.length} to choose from`);
  return fresh;
});
// One source can have a bad day. When nothing comes back at all, something is broken
if (groups.every(group => group.length === 0)) throw new Error('No source found anything');

// What waits already gets fresh numbers, and new finds fill the free places
const waitingUrls = new Set(waiting.map(({ url }) => url));
const seenAgain = groups.flat().filter(({ tool }) => waitingUrls.has(tool.url));
const isNew = ({ tool }) => !waitingUrls.has(tool.url);
const chosen = choose(groups.map(group => group.filter(isNew)), Math.max(0, LIST_SIZE - waiting.length));
const list = (await each([...seenAgain, ...chosen], inspect)).filter(Boolean);
const added = list.filter(({ url }) => !waitingUrls.has(url)).length;

if (DRY_RUN) {
  console.log(JSON.stringify(list, null, 2));
} else {
  if (list.length) {
    // The status is left out, so a row that is reviewed right now stays reviewed
    await database('tool_suggestions?on_conflict=url', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(list),
    });
  }
  const total = waiting.length + added;
  console.log(`${added} new suggestions, ${total} waiting`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `waiting=${total}\n`);
}
