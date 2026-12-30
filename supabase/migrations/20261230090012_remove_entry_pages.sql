-- Entries only open in the side panel, so they need no address of their own
DROP TRIGGER set_ai_tools_page ON public.ai_tools;
DROP FUNCTION private.set_tool_page();
ALTER TABLE public.ai_tools DROP COLUMN page;
