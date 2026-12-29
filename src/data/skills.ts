import type { AITool } from '@/types';

// Prompts are written for Trove. Words in square brackets are the parts a reader fills in
export const skills: AITool[] = [
  {
    id: 'prompt-rewrite',
    kind: 'skill',
    format: 'Prompt',
    name: 'Make it clearer',
    description: 'Rewrites a text in plain words without changing what it says.',
    category: 'Writing',
    tags: ['editing', 'plain language'],
    prompt: `Rewrite the text below so that [audience] understands it on the first read.

Use short sentences and everyday words. Keep every fact, number and name. Do not add anything new.

Text:
[paste your text]`,
  },
  {
    id: 'skill-frontend-design',
    kind: 'skill',
    format: 'Skill',
    name: 'Frontend design',
    author: 'Anthropic',
    description: 'Teaches your AI app to build web pages that look designed, not generated.',
    url: 'https://github.com/anthropics/skills/tree/main/skills/frontend-design',
    category: 'Design',
    tags: ['web design', 'components'],
    command: 'npx skills add anthropics/skills --skill frontend-design',
    features: ['Picks a clear visual direction', 'Chooses type and color with care', 'Works for pages and components'],
    source_url: 'https://github.com/anthropics/skills/tree/main/skills/frontend-design',
    checked_at: '2026-12-29',
  },
  {
    id: 'prompt-review',
    kind: 'skill',
    format: 'Prompt',
    name: 'Code review',
    description: 'Finds real problems in a change and explains how each one would show up.',
    category: 'Development',
    tags: ['code review', 'bugs'],
    prompt: `Review the change below as a senior [language] developer.

Report only problems that would affect a user or break something. For each one, give:
1. The line
2. What goes wrong, with an example
3. The smallest fix

If there are none, say so.

Change:
[paste the diff]`,
  },
  {
    id: 'skill-pdf',
    kind: 'skill',
    format: 'Skill',
    name: 'PDF',
    author: 'Anthropic',
    description: 'Reads, creates, merges and fills in PDF files.',
    url: 'https://github.com/anthropics/skills/tree/main/skills/pdf',
    category: 'Documents',
    tags: ['documents', 'forms'],
    command: 'npx skills add anthropics/skills --skill pdf',
    features: ['Extract text and tables', 'Merge and split files', 'Fill in forms'],
    source_url: 'https://github.com/anthropics/skills/tree/main/skills/pdf',
    checked_at: '2026-12-29',
  },
  {
    id: 'prompt-meeting',
    kind: 'skill',
    format: 'Prompt',
    name: 'Meeting notes',
    description: 'Turns rough notes into decisions, tasks and open questions.',
    category: 'Productivity',
    tags: ['meetings', 'summary'],
    prompt: `Turn these meeting notes into three lists:

Decisions: what was agreed
Tasks: who does what, and by when
Open questions: what still needs an answer

Use only what is in the notes. Write "not said" where an owner or a date is missing.

Notes:
[paste your notes]`,
  },
  {
    id: 'skill-webapp-testing',
    kind: 'skill',
    format: 'Skill',
    name: 'Web app testing',
    author: 'Anthropic',
    description: 'Opens your web app in a browser and checks that it works.',
    url: 'https://github.com/anthropics/skills/tree/main/skills/webapp-testing',
    category: 'Development',
    tags: ['testing', 'automation'],
    command: 'npx skills add anthropics/skills --skill webapp-testing',
    features: ['Clicks through your app', 'Takes screenshots', 'Reads browser logs'],
    source_url: 'https://github.com/anthropics/skills/tree/main/skills/webapp-testing',
    checked_at: '2026-12-29',
  },
  {
    id: 'prompt-learn',
    kind: 'skill',
    format: 'Prompt',
    name: 'Patient tutor',
    description: 'Explains a topic one step at a time and checks that you follow.',
    category: 'Learning',
    tags: ['learning', 'tutor'],
    prompt: `Teach me [topic]. I already know [what you know].

Explain one idea at a time with an everyday example. After each idea, ask me one question and wait for my answer. If I get it wrong, explain it another way before you go on.`,
  },
  {
    id: 'prompt-email',
    kind: 'skill',
    format: 'Prompt',
    name: 'Tricky email',
    description: 'Drafts a calm and clear answer to a difficult message.',
    category: 'Writing',
    tags: ['email', 'tone'],
    prompt: `Draft a reply to the email below.

My goal: [what you want to happen]
Tone: calm, direct and friendly
Length: under 120 words

Answer every question they asked. End with one clear next step.

Email:
[paste the email]`,
  },
  {
    id: 'skill-xlsx',
    kind: 'skill',
    format: 'Skill',
    name: 'Spreadsheets',
    author: 'Anthropic',
    description: 'Creates, edits and analyzes spreadsheets with working formulas.',
    url: 'https://github.com/anthropics/skills/tree/main/skills/xlsx',
    category: 'Documents',
    tags: ['excel', 'data'],
    command: 'npx skills add anthropics/skills --skill xlsx',
    features: ['Write formulas that work', 'Clean up messy data', 'Make charts'],
    source_url: 'https://github.com/anthropics/skills/tree/main/skills/xlsx',
    checked_at: '2026-12-29',
  },
  {
    id: 'skill-mcp-builder',
    kind: 'skill',
    format: 'Skill',
    name: 'MCP builder',
    author: 'Anthropic',
    description: 'Guides your AI app through building an MCP server of your own.',
    url: 'https://github.com/anthropics/skills/tree/main/skills/mcp-builder',
    category: 'Development',
    tags: ['mcp', 'api'],
    command: 'npx skills add anthropics/skills --skill mcp-builder',
    features: ['Plan the tools to offer', 'Write the server', 'Test it'],
    source_url: 'https://github.com/anthropics/skills/tree/main/skills/mcp-builder',
    checked_at: '2026-12-29',
  },
  {
    id: 'skill-skill-creator',
    kind: 'skill',
    format: 'Skill',
    name: 'Skill creator',
    author: 'Anthropic',
    description: 'Helps you write a skill of your own and test how well it works.',
    url: 'https://github.com/anthropics/skills/tree/main/skills/skill-creator',
    category: 'Productivity',
    tags: ['skills', 'automation'],
    command: 'npx skills add anthropics/skills --skill skill-creator',
    features: ['Write the instructions', 'Test on real tasks'],
    source_url: 'https://github.com/anthropics/skills/tree/main/skills/skill-creator',
    checked_at: '2026-12-29',
  },
  {
    id: 'prompt-research',
    kind: 'skill',
    format: 'Prompt',
    name: 'Compare options',
    description: 'Weighs choices side by side and recommends one.',
    category: 'Productivity',
    tags: ['decisions', 'research'],
    prompt: `Help me choose between [option A] and [option B] for [purpose].

What matters most to me: [your priorities]

Compare them in a short table. Then recommend one and say what would change your mind. Tell me when you are not sure about a fact.`,
  },
];
