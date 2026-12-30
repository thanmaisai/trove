-- What the weekly job found. Nothing here is public until the admin adds it to ai_tools
CREATE TABLE public.tool_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- The same address as in tool. A reviewed row stays, so the job never suggests it again
  url TEXT NOT NULL UNIQUE,
  -- The entry as it goes into ai_tools
  tool JSONB NOT NULL CHECK (tool->>'kind' IN ('app', 'mcp', 'skill')),
  verdict TEXT NOT NULL CHECK (verdict IN ('official', 'good', 'check')),
  -- Why it is here, for example "65K stars on GitHub"
  signals TEXT[] NOT NULL DEFAULT '{}',
  -- What to look at before adding it
  warnings TEXT[] NOT NULL DEFAULT '{}',
  score REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'added', 'skipped')),
  found_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMP WITH TIME ZONE
);
ALTER TABLE public.tool_suggestions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only the admin can read tool_suggestions" ON public.tool_suggestions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can review tool_suggestions" ON public.tool_suggestions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

REVOKE ALL ON public.tool_suggestions FROM anon, authenticated;
GRANT SELECT, UPDATE (status, reviewed_at) ON public.tool_suggestions TO authenticated;
GRANT ALL ON public.tool_suggestions TO service_role;

-- Publishes some suggestions and drops others, all in one go. Returns how many entries are new.
-- It runs as the person who calls it, so the policies of every table still decide
CREATE FUNCTION public.review_suggestions(add_ids UUID[], skip_ids UUID[]) RETURNS INTEGER
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  added INTEGER;
BEGIN
  WITH chosen AS (
    SELECT jsonb_populate_record(NULL::public.ai_tools, tool) AS entry
    FROM public.tool_suggestions
    WHERE id = ANY (add_ids) AND status = 'waiting'
  ), new_tools AS (
    INSERT INTO public.ai_tools
      (kind, name, description, url, category, tags, favicon, author, format, slug, address, command, sign_in)
    SELECT (entry).kind, (entry).name, (entry).description, (entry).url, (entry).category,
      coalesce((entry).tags, '{}'), (entry).favicon, (entry).author, (entry).format, (entry).slug,
      (entry).address, (entry).command, (entry).sign_in
    FROM chosen
    -- Somebody added it by hand in the meantime
    ON CONFLICT (url) DO NOTHING
    RETURNING id, kind, address, command
  ), notes AS (
    -- What the job cannot find out joins the list of entries that need an update
    INSERT INTO public.ai_tool_updates (tool_id, note)
    SELECT id, CASE kind WHEN 'app' THEN 'The price is missing.' ELSE 'The setup is missing.' END
    FROM new_tools
    WHERE kind = 'app' OR (address IS NULL AND command IS NULL)
  )
  SELECT count(*) INTO added FROM new_tools;

  UPDATE public.tool_suggestions
  SET status = CASE WHEN id = ANY (add_ids) THEN 'added' ELSE 'skipped' END, reviewed_at = now()
  WHERE id = ANY (add_ids || skip_ids) AND status = 'waiting';
  RETURN added;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.review_suggestions(UUID[], UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_suggestions(UUID[], UUID[]) TO authenticated;
