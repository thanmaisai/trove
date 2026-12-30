/**
 * Looks at what Trove has already: dead links, changed skills and known warning signs.
 * It never edits an entry. What needs a person joins the list of entries to update.
 *
 *   node scripts/suggestions/recheck.mjs            saves the result
 *   node scripts/suggestions/recheck.mjs --dry-run  prints it instead, and needs no secret key
 */
import { GITHUB_CHECKS, LINK_CHECKS } from './config.mjs';
import { DRY_RUN, output, readAll, save } from './database.mjs';
import { isReachable, scan } from './safety.mjs';
import { each, repoOf } from './tools.mjs';

const lastScan = ({ check }) => (check ? Date.parse(check.scanned_at) : 0);

/** The entries whose last check is the longest ago. GitHub answers only so many questions in an hour. */
function chooseEntries(tools) {
  let left = GITHUB_CHECKS;
  return tools
    .filter(({ url }) => url?.startsWith('https://'))
    .sort((a, b) => lastScan(a) - lastScan(b))
    .filter(({ kind, url }) => !['mcp', 'skill'].includes(kind) || !repoOf(url) || left-- > 0)
    .slice(0, LINK_CHECKS);
}

/** The new row of tool_checks, and what a person should look at. */
function compare({ id, check }, isAlive, found) {
  const failures = isAlive ? 0 : (check?.failures ?? 0) + 1;
  const notes = failures > 1 ? ['The link does not work.'] : [];
  // Nothing to say about an entry that was never looked at
  if (!found && !check && isAlive) return { notes };

  const row = {
    tool_id: id,
    scanned_at: found ? new Date().toISOString() : (check?.scanned_at ?? new Date().toISOString()),
    maker: (found ?? check)?.maker ?? null,
    has_scripts: (found ?? check)?.has_scripts ?? null,
    warnings: (found ?? check)?.warnings ?? [],
    fingerprint: (found ?? check)?.fingerprint ?? null,
    approved_fingerprint: check?.approved_fingerprint ?? found?.fingerprint ?? null,
    failures: Math.min(failures, 1000),
  };
  if (!found || !check) return { row, notes };

  const fresh = found.warnings.filter(warning => !check.warnings.includes(warning));
  const newScripts = check.has_scripts === false && found.has_scripts === true;
  if (fresh.length) notes.push(`New warning signs: ${fresh.join('. ')}.`);
  if (newScripts) notes.push('It brings scripts now.');
  if (row.fingerprint !== row.approved_fingerprint) {
    // Known makers improve their skills all the time, which is only news when it adds a risk
    if (found.maker && !fresh.length && !newScripts && !check.changed) row.approved_fingerprint = row.fingerprint;
    else notes.push('The files of the skill changed.');
  }
  return { row, notes };
}

const tools = (await readAll('ai_tools?select=id,kind,name,url,command,check:tool_checks(*),update:ai_tool_updates(note)').catch(error => {
  // The public key of a dry run cannot read the list of updates
  if (!DRY_RUN) throw error;
  return readAll('ai_tools?select=id,kind,name,url,command,check:tool_checks(*)');
}));
const chosen = chooseEntries(tools);
const results = (await each(chosen, async tool => {
  const [isAlive, found] = await Promise.all([isReachable(tool.url), scan(tool).catch(() => null)]);
  return { tool, isAlive, found, ...compare(tool, isAlive, found) };
}, 12)).filter(Boolean);

const dead = results.filter(({ isAlive }) => !isAlive);
const unread = results.filter(({ found }) => !found);
console.log(`${results.length} of ${tools.length} entries checked: ${dead.length} links failed, ${unread.length} could not be read`);
// Half of the internet is never down. Then this computer has a problem, and saving it would accuse good entries
if (dead.length > results.length / 2) throw new Error('Most links failed, so nothing was saved');

const rows = results.map(({ row }) => row).filter(Boolean);
const updates = results.flatMap(({ tool, notes }) => {
  const known = tool.update?.note ?? '';
  const news = notes.filter(note => !known.includes(note));
  return news.length ? [{ tool_id: tool.id, note: [known, ...news].filter(Boolean).join(' ').slice(0, 2000) }] : [];
});

if (DRY_RUN) {
  console.log(JSON.stringify({ rows, updates, dead: dead.map(({ tool }) => tool.name), unread: unread.map(({ tool }) => tool.name) }, null, 2));
} else {
  await save('tool_checks', 'tool_id', rows);
  await save('ai_tool_updates', 'tool_id', updates);
  await output('updates', (await readAll('ai_tool_updates?select=tool_id', 'tool_id')).length);
  await output('reports', (await readAll('tool_reports?select=id')).length);
  console.log(`${updates.length} entries joined the list of updates`);
}
