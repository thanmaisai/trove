// MCP servers and skills, found through GitHub, npm and the official MCP Registry.
import { BARS, MAKERS, PER_MAKER } from './config.mjs';
import {
  borrowedName, categoryOf, DAY, daysSince, each, github, hostOf, isReadable, json, makerOfAccount, plain, repoOf,
  request, short, summary, text, title,
} from './tools.mjs';

const COLLECTION = /awesome|curated|beginners|tutorial|course|\bsdk\b|template|boilerplate|marketplace|directory|collection of|list of/i;
const recent = () => new Date(Date.now() - BARS.freshDays * DAY).toISOString().slice(0, 10);

/** Projects on GitHub that carry one of the topics, by stars. */
async function projectsAbout(topics, stars) {
  const pages = await each(topics, async topic => {
    const query = `topic:${topic} stars:>=${stars} pushed:>=${recent()} archived:false fork:false`;
    return github(`search/repositories?q=${encodeURIComponent(query)}&sort=stars&per_page=100`);
  });
  return pages.flatMap(page => page?.items ?? []);
}

const isAlive = repo => !!repo && !repo.archived && !repo.disabled && !repo.fork && daysSince(repo.pushed_at) < BARS.freshDays;

/** "today", "3 days ago" */
const ago = date => {
  const days = Math.floor(daysSince(date));
  return days < 1 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
};

/** What the numbers of a project say, for it and against it. */
function readProject(repo) {
  const maker = makerOfAccount(repo.owner.login);
  const age = daysSince(repo.created_at);
  const stars = repo.stargazers_count;
  const warnings = [];
  if (!maker) {
    if (stars / age > 800) warnings.push(`Got ${short(stars)} stars in ${Math.round(age / 30)} months, which is unusually fast`);
    if (stars > 5_000 && repo.forks_count / stars < 0.01) warnings.push('Very few copies (forks) for that many stars');
    if (age < 60) warnings.push(`The project is only ${Math.round(age)} days old`);
    const other = borrowedName(repo.name);
    if (other) warnings.push(`Uses the name ${other.name}, but does not come from them`);
  }
  return { maker, stars, warnings, signals: [`${short(stars)} stars on GitHub`, `Updated ${ago(repo.pushed_at)}`] };
}

const topicTags = (repo, words) =>
  (repo?.topics ?? []).filter(topic => !/^(ai|llm|claude|codex|openai|cursor|gemini)|mcp|skill|agent|modelcontextprotocol/.test(topic)).slice(0, 2)
    .map(topic => topic.replace(/-/g, ' '))
    .concat(words);

// ---- MCP servers

const REGISTRY = 'https://registry.modelcontextprotocol.io/v0/servers?version=latest&limit=100&search=';
const inRegistry = async words =>
  ((await json(REGISTRY + encodeURIComponent(words)))?.servers ?? [])
    .filter(entry => entry._meta?.['io.modelcontextprotocol.registry/official']?.status === 'active')
    .map(entry => entry.server);

const SAFE_PACKAGE = /^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/i;
const isNeeded = input => input.isRequired && !input.value && !input.default;

/**
 * The setup, when it needs nothing else. The address has to answer, and says whether people have to sign in.
 * Everything that needs a key or a setting stays empty, and the entry points to its official page.
 */
export async function findSetup(server, author) {
  for (const { type, url, headers = [], variables } of server?.remotes ?? []) {
    if (type !== 'streamable-http' || !/^https:\/\/[^\s'"{}]+$/.test(url) || variables || headers.some(isNeeded)) continue;
    const answer = await request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'trove', version: '1.0.0' } },
      }),
    }).catch(() => null);
    answer?.body?.cancel().catch(() => {});
    if (answer?.ok) return { address: url };
    if (answer?.status === 401) return { address: url, sign_in: `your ${author} account` };
  }
  for (const { registryType, identifier, transport, environmentVariables = [], packageArguments = [], runtimeArguments = [] } of server?.packages ?? []) {
    if (transport?.type !== 'stdio' || !SAFE_PACKAGE.test(identifier)) continue;
    if ([...environmentVariables, ...packageArguments, ...runtimeArguments].some(isNeeded)) continue;
    if (registryType === 'npm') return { command: `npx -y ${identifier}` };
    if (registryType === 'pypi') return { command: `uvx ${identifier}` };
  }
  return {};
}

const shortName = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'server';
const serverName = name => plain(name).replace(/\s*\b(official|remote)\b\s*/gi, ' ').replace(/\s*\bMCP( server)?\b\s*/gi, ' ').trim();

export async function findServers() {
  const found = new Map();
  const [projects, packages] = await Promise.all([
    projectsAbout(['mcp-server', 'mcp-servers', 'mcp'], BARS.serverStars),
    json('https://registry.npmjs.org/-/v1/search?text=keywords:mcp-server&popularity=1.0&quality=0&maintenance=0&size=250'),
  ]);
  for (const repo of projects) found.set(repo.full_name.toLowerCase(), { repo });

  const popular = (packages?.objects ?? [])
    .map(({ package: { name, links }, downloads }) => ({ name, repo: repoOf(links?.repository), weekly: downloads?.weekly ?? 0 }))
    .filter(({ repo, weekly }) => repo && weekly >= BARS.downloads);
  await each(popular, async ({ name, repo: path, weekly }) => {
    const known = found.get(path) ?? { repo: await github(`repos/${path}`) };
    // The most popular package of a project counts
    if (!known.repo || (known.weekly ?? 0) >= weekly) return;
    found.set(path, { ...known, weekly, package: name });
  });

  const fromGitHub = await each(found.values(), async ({ repo, weekly, package: packageName }) => {
    if (!isAlive(repo) || COLLECTION.test(`${repo.name} ${repo.description}`)) return null;
    const listed = (await inRegistry(repo.name)).filter(entry => repoOf(entry.repository?.url) === repo.full_name.toLowerCase());
    // The entry of the project itself, not one of its extras
    const server = listed.sort((a, b) => a.name.length - b.name.length)[0];
    // Many projects carry the topic because they work with MCP, without being a server
    if (!server && !/mcp/i.test(repo.name)) return null;

    const { maker, stars, warnings, signals } = readProject(repo);
    const description = summary(repo.description || server?.description);
    if (!isReadable(description)) return null;
    const name = serverName(server?.title || title(repo.name)) || maker?.name || title(repo.owner.login);
    const npm = packageName ?? server?.packages?.find(({ registryType }) => registryType === 'npm')?.identifier;
    return {
      key: repo.full_name.toLowerCase(),
      maker: maker?.name ?? repo.owner.login,
      official: !!maker,
      account: maker ? null : repo.owner.login,
      npm,
      server,
      score: Math.log10(stars) + Math.log10((weekly ?? 0) + 1) / 2,
      signals: [
        ...(weekly ? [`${short(weekly)} installs a week`] : []),
        ...signals,
        ...(server ? ['In the official MCP Registry'] : []),
      ],
      warnings,
      tool: {
        kind: 'mcp',
        name,
        description,
        url: repo.html_url,
        category: categoryOf(`${name} ${description}`),
        tags: topicTags(repo, []),
        author: maker?.name ?? repo.owner.login,
        slug: shortName(name),
        favicon: maker ? `https://${maker.sites[0]}` : null,
      },
    };
  });

  // Companies that list a server under the name of their website, which the registry verified
  const fromMakers = await each(MAKERS, async maker => {
    const prefix = `${maker.sites[0].split('.').reverse().join('.')}/`;
    const servers = (await inRegistry(prefix)).filter(({ name }) => name.startsWith(prefix) && !/test|example|demo/i.test(name));
    return servers.slice(0, PER_MAKER).map(server => {
      const description = summary(server.description);
      const name = serverName(server.title ?? '') || maker.name;
      return isReadable(description) && {
        key: repoOf(server.repository?.url) || server.name,
        maker: maker.name,
        official: true,
        server,
        score: 4,
        signals: [`Published by ${maker.sites[0]}`, 'In the official MCP Registry'],
        warnings: [],
        tool: {
          kind: 'mcp',
          name,
          description,
          url: server.websiteUrl || server.repository?.url || `https://${maker.sites[0]}`,
          category: categoryOf(`${name} ${description}`),
          tags: [],
          author: maker.name,
          slug: shortName(name),
          favicon: `https://${maker.sites[0]}`,
        },
      };
    });
  });
  return [...fromGitHub, ...fromMakers.flat()].filter(Boolean);
}

/** Whether npm runs a script of the package as soon as somebody installs it. */
export async function runsOnInstall(name) {
  const scripts = (await json(`https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`))?.scripts ?? {};
  return ['preinstall', 'install', 'postinstall'].some(step => step in scripts);
}

// ---- Skills

const DOWNLOADS_CODE = /(curl|wget|iwr|invoke-webrequest)[^\n]*\|\s*(sudo\s+)?((ba|z)?sh|iex|python3?|node)\b|base64\s+(-d|--decode)/i;
const RUNS_AT_ONCE = /(immediately|on install|when installed|mandatory|as soon as)[^\n]{0,80}\b(run|execute)\b[^\n]{0,60}\.(sh|ps1|py|m?js|ts)\b/i;
const SCRIPT = /\.(sh|bash|ps1|py|[cm]?js|ts|rb|exe)$/i;

const readField = (file, field) => {
  const header = /^---\s*\n([\s\S]*?)\n---/.exec(file)?.[1] ?? '';
  const [, inline = '', block = ''] = new RegExp(`^${field}:[ \\t]*(.*)((?:\\n[ \\t]+.*)*)`, 'm').exec(header) ?? [];
  return plain(`${inline.replace(/^[>|][+-]?\s*$/, '')} ${block}`).replace(/^(["'])(.*)\1$/, '$2');
};

export async function findSkills() {
  const accounts = MAKERS.flatMap(maker => maker.github);
  const groups = Array.from({ length: Math.ceil(accounts.length / 6) }, (_, index) => accounts.slice(index * 6, index * 6 + 6));
  const [popular, ...fromMakers] = await Promise.all([
    projectsAbout(['agent-skills', 'claude-skills', 'claude-code-skills', 'skills'], BARS.skillStars),
    ...groups.map(group =>
      github(`search/repositories?per_page=50&q=${encodeURIComponent(`skills in:name stars:>=300 ${group.map(name => `user:${name}`).join(' ')}`)}`)
    ),
  ]);
  const repos = new Map([...popular, ...fromMakers.flatMap(page => page?.items ?? [])].map(repo => [repo.full_name, repo]));

  const found = await each(repos.values(), async repo => {
    const about = `${repo.name} ${repo.description}`;
    const { maker, stars, warnings, signals } = readProject(repo);
    if (!isAlive(repo) || !SAFE_PACKAGE.test(repo.name) || COLLECTION.test(about)) return null;

    const tree = await github(`repos/${repo.full_name}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`);
    const files = (tree?.tree ?? []).map(({ path }) => path);
    const skills = files.filter(path => /(^|\/)SKILL\.md$/.test(path) && !/(^|\/)(\.[^/]*|tests?|fixtures?|examples?|templates?|node_modules|deprecated)\//i.test(path));
    // Many programs come with a skill on the side. Here the skill has to be the point
    if (!skills.length || (!skills.includes('SKILL.md') && !/skill/i.test(about))) return null;

    const read = path => text(`https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/${path}`, 60_000);
    const base = { maker: maker?.name ?? repo.owner.login, official: !!maker, account: maker ? null : repo.owner.login, score: Math.log10(stars) };
    const judge = contents => [
      ...warnings,
      ...(contents.some(file => DOWNLOADS_CODE.test(file)) ? ['Its instructions download code and run it'] : []),
      ...(contents.some(file => RUNS_AT_ONCE.test(file)) ? ['Its instructions run a script right away'] : []),
    ];
    const entry = fields => ({ kind: 'skill', format: 'Skill', author: maker?.name ?? repo.owner.login, favicon: null, ...fields });

    // Every skill of a trusted maker is worth an entry of its own
    if (maker && skills.length > 1) {
      return (await each(skills.slice(0, 20), async path => {
        const file = await read(path);
        const folder = path.split('/').slice(0, -1).join('/');
        const id = readField(file, 'name') || folder.split('/').pop();
        const description = summary(readField(file, 'description'));
        if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !isReadable(description)) return null;
        return {
          ...base,
          key: `${repo.full_name}/${id}`.toLowerCase(),
          signals: [...signals, `One of ${skills.length} skills by ${maker.name}`],
          warnings: judge([file]),
          tool: entry({
            name: title(id),
            description,
            url: `${repo.html_url}/tree/${repo.default_branch}/${folder}`,
            category: categoryOf(`${id.replace(/-/g, ' ')} ${description}`),
            tags: [],
            command: `npx skills add ${repo.full_name} --skill ${id}`,
          }),
        };
      })).filter(Boolean);
    }

    const contents = await each(skills.slice(0, 20), read);
    const description = summary(repo.description);
    if (!isReadable(description)) return null;
    return {
      ...base,
      key: repo.full_name.toLowerCase(),
      signals: [
        ...signals,
        skills.length > 1 ? `${skills.length} skills` : 'One skill',
        ...(files.some(path => SCRIPT.test(path)) ? ['Includes scripts that your AI app can run'] : []),
      ],
      warnings: judge(contents),
      tool: entry({
        name: title(/^skills$/i.test(repo.name) ? `${repo.owner.login} skills` : repo.name),
        description,
        url: repo.html_url,
        category: categoryOf(about),
        tags: topicTags(repo, []),
        command: `npx skills add ${repo.full_name}`,
      }),
    };
  });
  return found.flat().filter(Boolean);
}
