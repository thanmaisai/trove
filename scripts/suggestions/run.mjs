/**
 * Looks for popular apps, MCP servers and skills, and saves the best ones for the admin to review.
 * Needs the GitHub command line tool and `unzip`. Design: docs/specs/2026-12-30-weekly-suggestions-design.md
 *
 *   node scripts/suggestions/run.mjs            saves the list
 *   node scripts/suggestions/run.mjs --dry-run  prints it instead, and needs no secret key
 */
import { findApps, siteAge } from './apps.mjs';
import { LIST_SIZE, PER_MAKER } from './config.mjs';
import { DRY_RUN, output, readAll, save } from './database.mjs';
import { findServers, findSetup, findSkills } from './projects.mjs';
import { isReachable, runsOnInstall, scan } from './safety.mjs';
import { categoryOf, daysSince, each, github, hostOf, repoOf, sameName } from './tools.mjs';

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
  const [isAlive, owner, age, installs, setup, safety] = await Promise.all([
    isReachable(tool.url),
    account && github(`users/${account}`),
    host && siteAge(host),
    npm && runsOnInstall(npm),
    tool.kind === 'mcp' ? findSetup(server, tool.author) : {},
    scan(tool),
  ]);
  if (!isAlive || !tool.url.startsWith('https://')) return null;

  const found = [...warnings, ...(safety?.warnings ?? [])];
  if (owner && daysSince(owner.created_at) < 90) found.push(`The GitHub account is only ${Math.round(daysSince(owner.created_at))} days old`);
  if (age !== null && age < 180) found.push(`The website name was registered only ${Math.round(age)} days ago`);
  if (installs) found.push('Runs a script when it is installed');
  return {
    url: tool.url,
    // What the admin approves also becomes the first safety check of the entry
    tool: { ...tool, ...setup, ...(safety && { safety }) },
    verdict: found.length ? 'check' : official ? 'official' : 'good',
    signals,
    warnings: [...new Set(found)],
    score: Math.round(score * 100) / 100,
  };
}

/** Adds the same checks to what a visitor suggested. It always stays under "Check first". */
async function inspectVisitor({ url, tool, signals }) {
  const [isAlive, safety] = await Promise.all([isReachable(url), scan(tool)]);
  return {
    url,
    tool: { ...tool, category: categoryOf(`${tool.name} ${tool.description}`), ...(safety && { safety }) },
    verdict: 'check',
    signals,
    warnings: [...(isAlive ? [] : ['The link does not work']), ...(safety?.warnings ?? [])],
    score: 0,
  };
}

const [tools, suggestions] = await Promise.all([
  readAll('ai_tools?select=id,kind,name,url,address,command'),
  DRY_RUN ? [] : readAll('tool_suggestions?select=id,url,status,sent_by,tool,signals'),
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
const chosen = choose(groups.map(group => group.filter(isNew)), Math.max(0, LIST_SIZE - waiting.filter(({ sent_by }) => !sent_by).length));
const found = (await each([...seenAgain, ...chosen], inspect)).filter(Boolean);
const added = found.filter(({ url }) => !waitingUrls.has(url)).length;
const foundUrls = new Set(found.map(({ url }) => url));
const fromVisitors = waiting.filter(({ url, sent_by, tool }) => sent_by && !tool.safety && !foundUrls.has(url));
const list = [...found, ...(await each(fromVisitors, inspectVisitor)).filter(Boolean)];

if (DRY_RUN) {
  console.log(JSON.stringify(list, null, 2));
} else {
  // The status is left out, so a row that is reviewed right now stays reviewed
  await save('tool_suggestions', 'url', list);
  const total = waiting.length + added;
  console.log(`${added} new suggestions, ${total} waiting`);
  await output('waiting', total);
}
