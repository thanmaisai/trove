-- The directory now holds three kinds of entries: apps, MCP servers and skills.
-- Adds columns only. The entries that are already there become apps.

ALTER TABLE public.ai_tools
  ADD COLUMN kind TEXT NOT NULL DEFAULT 'app' CHECK (kind IN ('app', 'mcp', 'skill')),
  -- Who makes the MCP server or skill
  ADD COLUMN author TEXT,
  -- Skills: a prompt to copy, or a skill to install
  ADD COLUMN format TEXT CHECK (format IN ('Prompt', 'Skill')),
  ADD COLUMN prompt TEXT,
  -- MCP servers: the short name in setup commands, then an address (online) or a command (on your computer).
  -- Installable skills use the command as well
  ADD COLUMN slug TEXT CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  ADD COLUMN address TEXT CHECK (address ~ '^https://[^\s''"]+$'),
  ADD COLUMN command TEXT CHECK (command !~ '[\n\r''"]'),
  -- The account needed, for example "your GitHub account". Empty when none is needed
  ADD COLUMN sign_in TEXT,
  -- Apps
  ADD COLUMN price_note TEXT,
  ADD COLUMN student_offer TEXT,
  -- When somebody last compared the entry with the official page, and which page that was
  ADD COLUMN source_url TEXT,
  ADD COLUMN checked_at DATE;

-- Prompts have no website, and only apps have a price
ALTER TABLE public.ai_tools
  ALTER COLUMN url DROP NOT NULL,
  ALTER COLUMN pricing DROP NOT NULL;

ALTER TABLE public.ai_tools
  ADD CONSTRAINT ai_tools_fields_match_kind CHECK (
    CASE kind
      WHEN 'app' THEN url IS NOT NULL AND pricing IS NOT NULL
      WHEN 'mcp' THEN url IS NOT NULL AND slug IS NOT NULL AND num_nonnulls(address, command) = 1
      ELSE CASE format
        WHEN 'Prompt' THEN prompt IS NOT NULL
        WHEN 'Skill' THEN url IS NOT NULL AND command IS NOT NULL
        ELSE FALSE
      END
    END
  ),
  ADD CONSTRAINT ai_tools_checked_has_source CHECK (num_nonnulls(checked_at, source_url) <> 1);

CREATE INDEX idx_ai_tools_kind_name ON public.ai_tools (kind, name);

-- First MCP servers, skills and prompts
INSERT INTO public.ai_tools
  (kind, name, description, url, favicon, category, tags, features, author, format, slug, address, command, sign_in, prompt)
VALUES
  ('mcp', 'GitHub', 'Lets your AI app read code, manage issues and review pull requests.', 'https://github.com/github/github-mcp-server', NULL, 'Development', ARRAY['git', 'code review'], ARRAY['Search code and repositories', 'Create and update issues', 'Review pull requests'], 'GitHub', NULL, 'github', 'https://api.githubcopilot.com/mcp/', NULL, 'your GitHub account', NULL),
  ('mcp', 'Notion', 'Search, read and write the pages and databases in your workspace.', 'https://developers.notion.com/docs/mcp', 'https://www.notion.so', 'Productivity', ARRAY['notes', 'docs'], ARRAY['Search your workspace', 'Create and edit pages', 'Query databases'], 'Notion', NULL, 'notion', 'https://mcp.notion.com/mcp', NULL, 'your Notion account', NULL),
  ('mcp', 'Figma', 'Gives your AI app the layout, styles and components behind a design.', 'https://developers.figma.com/docs/figma-mcp-server/', 'https://www.figma.com', 'Design', ARRAY['design to code', 'components'], ARRAY['Read frames and components', 'Get colors, type and spacing', 'Turn a design into code'], 'Figma', NULL, 'figma', 'https://mcp.figma.com/mcp', NULL, 'your Figma account', NULL),
  ('mcp', 'Playwright', 'Lets your AI app use a real browser: open pages, click, type and check results.', 'https://github.com/microsoft/playwright-mcp', 'https://playwright.dev', 'Browser', ARRAY['testing', 'automation'], ARRAY['Open pages and click through them', 'Fill in forms', 'Test a website'], 'Microsoft', NULL, 'playwright', NULL, 'npx @playwright/mcp@latest', NULL, NULL),
  ('mcp', 'Context7', 'Up-to-date documentation and code examples for thousands of libraries.', 'https://context7.com', NULL, 'Development', ARRAY['docs', 'libraries'], ARRAY['Find the right library', 'Read docs for your version'], 'Upstash', NULL, 'context7', 'https://mcp.context7.com/mcp', NULL, NULL, NULL),
  ('mcp', 'Supabase', 'Manage projects, run queries and change the tables of your database.', 'https://supabase.com/docs/guides/getting-started/mcp', NULL, 'Data', ARRAY['database', 'postgres'], ARRAY['Run SQL queries', 'Create migrations', 'Read logs'], 'Supabase', NULL, 'supabase', 'https://mcp.supabase.com/mcp', NULL, 'your Supabase account', NULL),
  ('mcp', 'Linear', 'Find, create and update issues and projects while you talk to your AI app.', 'https://linear.app/docs/mcp', NULL, 'Productivity', ARRAY['issues', 'planning'], ARRAY['Create and update issues', 'Search projects', 'Add comments'], 'Linear', NULL, 'linear', 'https://mcp.linear.app/mcp', NULL, 'your Linear account', NULL),
  ('mcp', 'Sentry', 'Brings errors and their history into your editor, so your AI app can fix them.', 'https://mcp.sentry.dev', 'https://sentry.io', 'Development', ARRAY['errors', 'monitoring'], ARRAY['Look up errors', 'See the cause of a crash'], 'Sentry', NULL, 'sentry', 'https://mcp.sentry.dev/mcp', NULL, 'your Sentry account', NULL),
  ('mcp', 'Stripe', 'Look up customers and payments, and search the Stripe documentation.', 'https://docs.stripe.com/mcp', 'https://stripe.com', 'Data', ARRAY['payments', 'billing'], ARRAY['Find customers and payments', 'Search the docs'], 'Stripe', NULL, 'stripe', 'https://mcp.stripe.com', NULL, 'your Stripe account', NULL),
  ('mcp', 'Chrome DevTools', 'Inspect, debug and measure the speed of pages in a live Chrome browser.', 'https://github.com/ChromeDevTools/chrome-devtools-mcp', 'https://developer.chrome.com', 'Browser', ARRAY['debugging', 'performance'], ARRAY['Record a performance trace', 'Read console messages', 'Inspect network requests'], 'Google', NULL, 'chrome-devtools', NULL, 'npx chrome-devtools-mcp@latest', NULL, NULL),
  ('mcp', 'Filesystem', 'Read, search and edit files in the folders you choose.', 'https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem', 'https://modelcontextprotocol.io', 'Data', ARRAY['files', 'documents'], ARRAY['Read and write files', 'Search folders', 'Only the folders you allow'], 'Model Context Protocol', NULL, 'filesystem', NULL, 'npx -y @modelcontextprotocol/server-filesystem /path/to/your/folder', NULL, NULL),
  ('mcp', 'Hugging Face', 'Search models, datasets, papers and demo apps on the Hugging Face Hub.', 'https://huggingface.co/mcp', NULL, 'Data', ARRAY['models', 'datasets'], ARRAY['Search models and datasets', 'Find papers', 'Run demo apps'], 'Hugging Face', NULL, 'huggingface', 'https://huggingface.co/mcp', NULL, 'your Hugging Face account', NULL),
  ('skill', 'Make it clearer', 'Rewrites a text in plain words without changing what it says.', NULL, NULL, 'Writing', ARRAY['editing', 'plain language'], NULL, NULL, 'Prompt', NULL, NULL, NULL, NULL, E'Rewrite the text below so that [audience] understands it on the first read.\n\nUse short sentences and everyday words. Keep every fact, number and name. Do not add anything new.\n\nText:\n[paste your text]'),
  ('skill', 'Frontend design', 'Teaches your AI app to build web pages that look designed, not generated.', 'https://github.com/anthropics/skills/tree/main/skills/frontend-design', NULL, 'Design', ARRAY['web design', 'components'], ARRAY['Picks a clear visual direction', 'Chooses type and color with care', 'Works for pages and components'], 'Anthropic', 'Skill', NULL, NULL, 'npx skills add anthropics/skills --skill frontend-design', NULL, NULL),
  ('skill', 'Code review', 'Finds real problems in a change and explains how each one would show up.', NULL, NULL, 'Development', ARRAY['code review', 'bugs'], NULL, NULL, 'Prompt', NULL, NULL, NULL, NULL, E'Review the change below as a senior [language] developer.\n\nReport only problems that would affect a user or break something. For each one, give:\n1. The line\n2. What goes wrong, with an example\n3. The smallest fix\n\nIf there are none, say so.\n\nChange:\n[paste the diff]'),
  ('skill', 'PDF', 'Reads, creates, merges and fills in PDF files.', 'https://github.com/anthropics/skills/tree/main/skills/pdf', NULL, 'Documents', ARRAY['documents', 'forms'], ARRAY['Extract text and tables', 'Merge and split files', 'Fill in forms'], 'Anthropic', 'Skill', NULL, NULL, 'npx skills add anthropics/skills --skill pdf', NULL, NULL),
  ('skill', 'Meeting notes', 'Turns rough notes into decisions, tasks and open questions.', NULL, NULL, 'Productivity', ARRAY['meetings', 'summary'], NULL, NULL, 'Prompt', NULL, NULL, NULL, NULL, E'Turn these meeting notes into three lists:\n\nDecisions: what was agreed\nTasks: who does what, and by when\nOpen questions: what still needs an answer\n\nUse only what is in the notes. Write "not said" where an owner or a date is missing.\n\nNotes:\n[paste your notes]'),
  ('skill', 'Web app testing', 'Opens your web app in a browser and checks that it works.', 'https://github.com/anthropics/skills/tree/main/skills/webapp-testing', NULL, 'Development', ARRAY['testing', 'automation'], ARRAY['Clicks through your app', 'Takes screenshots', 'Reads browser logs'], 'Anthropic', 'Skill', NULL, NULL, 'npx skills add anthropics/skills --skill webapp-testing', NULL, NULL),
  ('skill', 'Patient tutor', 'Explains a topic one step at a time and checks that you follow.', NULL, NULL, 'Learning', ARRAY['learning', 'tutor'], NULL, NULL, 'Prompt', NULL, NULL, NULL, NULL, E'Teach me [topic]. I already know [what you know].\n\nExplain one idea at a time with an everyday example. After each idea, ask me one question and wait for my answer. If I get it wrong, explain it another way before you go on.'),
  ('skill', 'Tricky email', 'Drafts a calm and clear answer to a difficult message.', NULL, NULL, 'Writing', ARRAY['email', 'tone'], NULL, NULL, 'Prompt', NULL, NULL, NULL, NULL, E'Draft a reply to the email below.\n\nMy goal: [what you want to happen]\nTone: calm, direct and friendly\nLength: under 120 words\n\nAnswer every question they asked. End with one clear next step.\n\nEmail:\n[paste the email]'),
  ('skill', 'Spreadsheets', 'Creates, edits and analyzes spreadsheets with working formulas.', 'https://github.com/anthropics/skills/tree/main/skills/xlsx', NULL, 'Documents', ARRAY['excel', 'data'], ARRAY['Write formulas that work', 'Clean up messy data', 'Make charts'], 'Anthropic', 'Skill', NULL, NULL, 'npx skills add anthropics/skills --skill xlsx', NULL, NULL),
  ('skill', 'MCP builder', 'Guides your AI app through building an MCP server of your own.', 'https://github.com/anthropics/skills/tree/main/skills/mcp-builder', NULL, 'Development', ARRAY['mcp', 'api'], ARRAY['Plan the tools to offer', 'Write the server', 'Test it'], 'Anthropic', 'Skill', NULL, NULL, 'npx skills add anthropics/skills --skill mcp-builder', NULL, NULL),
  ('skill', 'Skill creator', 'Helps you write a skill of your own and test how well it works.', 'https://github.com/anthropics/skills/tree/main/skills/skill-creator', NULL, 'Productivity', ARRAY['skills', 'automation'], ARRAY['Write the instructions', 'Test on real tasks'], 'Anthropic', 'Skill', NULL, NULL, 'npx skills add anthropics/skills --skill skill-creator', NULL, NULL),
  ('skill', 'Compare options', 'Weighs choices side by side and recommends one.', NULL, NULL, 'Productivity', ARRAY['decisions', 'research'], NULL, NULL, 'Prompt', NULL, NULL, NULL, NULL, E'Help me choose between [option A] and [option B] for [purpose].\n\nWhat matters most to me: [your priorities]\n\nCompare them in a short table. Then recommend one and say what would change your mind. Tell me when you are not sure about a fact.')
ON CONFLICT (url) DO NOTHING;

-- Read on the official page on 29 December 2026
UPDATE public.ai_tools
SET pricing = 'Freemium',
  price_note = 'Free plan. Paid plans start at $10 a month.',
  student_offer = 'Free Student plan for verified students.',
  source_url = 'https://github.com/features/copilot/plans',
  checked_at = '2026-12-29'
WHERE url = 'https://github.com/features/copilot';
