// Known warning signs of an entry. It reads files and never runs them, and it cannot prove that something is safe.
import { createHash } from 'node:crypto';
import { daysSince, each, github, hostOf, json, makerOfAccount, makerOfSite, repoOf, request, text } from './tools.mjs';

const DOWNLOADS_CODE = /(curl|wget|iwr|invoke-webrequest)[^\n]*\|\s*(sudo\s+)?((ba|z)?sh|iex|python3?|node)\b|base64\s+(-d|--decode)/i;
const RUNS_AT_ONCE = /(immediately|on install|when installed|mandatory|as soon as)[^\n]{0,80}\b(run|execute)\b[^\n]{0,60}\.(sh|ps1|py|m?js|ts)\b/i;
// A free host that people used to hand out harmful skills
const BAD_HOST = /\bsurge\.sh\b/i;
export const SCRIPT = /\.(sh|bash|ps1|py|[cm]?js|ts|rb|exe)$/i;
const SKILL_FILE = /(^|\/)SKILL\.md$/;

/** What the instructions of a skill ask for that they should not. */
export const judge = contents => [
  ...(contents.some(file => DOWNLOADS_CODE.test(file)) ? ['Its instructions download code and run it'] : []),
  ...(contents.some(file => RUNS_AT_ONCE.test(file)) ? ['Its instructions run a script right away'] : []),
  ...(contents.some(file => BAD_HOST.test(file)) ? ['Its instructions link to a host that harmful skills have used'] : []),
];

/** Whether npm runs a script of the package as soon as somebody installs it. Null when npm does not answer. */
export async function runsOnInstall(name) {
  const details = await json(`https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`);
  return details && ['preinstall', 'install', 'postinstall'].some(step => step in (details.scripts ?? {}));
}

/** Whether a link still leads somewhere. A page that only refuses robots counts as alive. */
export async function isReachable(url) {
  for (const attempt of [1, 2]) {
    const status = await request(url)
      .then(response => (response.body?.cancel(), response.status))
      // A website that sends more headers than Node.js accepts did answer
      .catch(error => (error.cause?.code === 'UND_ERR_HEADERS_OVERFLOW' ? 200 : 0));
    if ([404, 410].includes(status)) return false;
    if (status) return true;
    if (attempt === 1) await new Promise(resolve => setTimeout(resolve, 2000));
  }
  return false;
}

// Places on the websites of known makers where anybody can publish something
const OPEN_TO_ALL = [
  /^(chrome|chromewebstore|docs|drive|sites|groups|play|script|storage|colab\.research)\.google\.com/,
  /^(marketplace|apps|hub|community|gist)\./,
  /\/(marketplace|community|templates|public|share|g|spaces)\//,
  /^huggingface\.co\/(?!docs|mcp|chat|$)/,
  /^(replicate|apify)\.com\/(?!docs|$)/,
  /^amazon\.com/,
];

/** The known maker that a link belongs to, or null. Better no maker than a wrong one. */
function makerOfLink(url) {
  const host = hostOf(url);
  if (host.endsWith('github.com')) return makerOfAccount(repoOf(url).split('/')[0])?.name ?? null;
  const place = `${host}${new URL(url).pathname}/`.replace(/\/+$/, '/');
  return OPEN_TO_ALL.some(pattern => pattern.test(place)) ? null : (makerOfSite(host)?.name ?? null);
}

// Several skills often share a project, which only has to be asked for once
const answers = new Map();
const askOnce = path => {
  if (!answers.has(path)) answers.set(path, github(path));
  return answers.get(path);
};

/** The files that an AI app gets when somebody installs the skill. Null when GitHub does not answer. */
async function readSkill(url) {
  const [, branch = 'HEAD', folder = ''] = /\/(?:tree|blob)\/([^/]+)\/?(.*?)\/?(?:SKILL\.md)?(?:[?#].*)?$/.exec(url) ?? [];
  const path = repoOf(url);
  const tree = await askOnce(`repos/${path}/git/trees/${encodeURIComponent(decodeURIComponent(branch))}?recursive=1`);
  // GitHub cuts off a very long list, and half a list proves nothing
  if (!tree?.tree || tree.truncated) return null;

  const inside = decodeURIComponent(folder);
  const files = tree.tree.filter(({ type, path: file }) => type === 'blob' && (!inside || file.startsWith(`${inside}/`)));
  const skills = files.filter(({ path: file }) => SKILL_FILE.test(file));
  const folders = skills.map(({ path: file }) => file.replace(/SKILL\.md$/, ''));
  // Next to a skill at the top lies the whole project, where only instructions and scripts matter
  const own = files.filter(({ path: file }) =>
    folders.some(start => (start ? file.startsWith(start) : SKILL_FILE.test(file) || SCRIPT.test(file)))
  );
  const contents = await each(skills.slice(0, 20), ({ path: file }) =>
    text(`https://raw.githubusercontent.com/${path}/${branch}/${file.split('/').map(encodeURIComponent).join('/')}`, 60_000)
  );
  // An empty answer is a failed download, so it must not pass as harmless
  if (!skills.length || contents.some(content => !content)) return null;
  return { files: own, contents };
}

const packageOf = command => /^npx\s+(?:-y\s+|--yes\s+)?(@?[^\s@]+)/.exec(command ?? '')?.[1];

/**
 * What there is to know about the safety of an entry, in the columns of the table tool_checks.
 * Null when something did not answer, so that a bad day never looks like a clean result.
 */
export async function scan({ kind, url, command }) {
  const maker = makerOfLink(url);
  const result = { maker, has_scripts: null, warnings: [], fingerprint: null };
  if (kind !== 'mcp' && kind !== 'skill') return result;

  const repo = repoOf(url);
  if (repo) {
    const project = await askOnce(`repos/${repo}`);
    if (!project) return null;
    if (project.archived) result.warnings.push('Its maker stopped working on it');
    if (!maker && daysSince(project.created_at) < 60) {
      result.warnings.push(
        /-kit$/i.test(project.name)
          ? 'A new project with a name like the ones of harmful skills'
          : `The project is only ${Math.round(daysSince(project.created_at))} days old`
      );
    }
  }

  if (kind === 'mcp') {
    const name = packageOf(command);
    const installs = name && (await runsOnInstall(name));
    if (installs === null) return null;
    if (installs) result.warnings.push('Runs a script when it is installed');
    return result;
  }

  if (!repo) return result;
  const source = /skills add (?:https:\/\/github\.com\/)?([\w.-]+\/[\w.-]+)/.exec(command ?? '')?.[1];
  if (source && source.toLowerCase() !== repo) result.warnings.push('The setup installs it from a different project');

  const skill = await readSkill(url);
  if (!skill) return null;
  const { files, contents } = skill;
  result.warnings.push(...judge(contents));
  if (files.some(({ path }) => /(^|\/)node_modules\//.test(path))) result.warnings.push('Brings its own copy of other programs');
  result.has_scripts = files.some(({ path }) => SCRIPT.test(path));
  result.fingerprint = createHash('sha256').update(files.map(({ path, sha }) => `${path} ${sha}`).sort().join('\n')).digest('hex');
  return result;
}
