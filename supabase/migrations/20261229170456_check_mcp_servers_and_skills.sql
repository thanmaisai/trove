-- Some servers cannot sign people in from Claude Code and Cursor. This is the page to create a token for them
ALTER TABLE public.ai_tools ADD COLUMN token_url TEXT CHECK (token_url ~ '^https://');

UPDATE public.ai_tools SET token_url = 'https://github.com/settings/personal-access-tokens' WHERE kind = 'mcp' AND slug = 'github';
UPDATE public.ai_tools SET command = 'npx -y chrome-devtools-mcp@latest' WHERE kind = 'mcp' AND slug = 'chrome-devtools';

-- Compared with the official pages on 29 December 2026. Hugging Face builds its setup on a page behind its sign-in
UPDATE public.ai_tools
SET source_url = CASE slug
    WHEN 'notion' THEN 'https://developers.notion.com/docs/get-started-with-mcp'
    WHEN 'figma' THEN 'https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/'
    WHEN 'context7' THEN 'https://github.com/upstash/context7'
    ELSE url
  END,
  checked_at = '2026-12-29'
WHERE (kind = 'mcp' AND slug <> 'huggingface') OR (kind = 'skill' AND format = 'Skill');
