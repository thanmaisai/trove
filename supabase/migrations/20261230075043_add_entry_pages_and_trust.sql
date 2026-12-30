-- A page for each entry, similar entries, safety checks, and notes from visitors

-- ---- The address of the page

-- For example "chatgpt" in /apps/chatgpt. It stays when the name changes, so that links keep working
ALTER TABLE public.ai_tools ADD COLUMN page TEXT CHECK (page ~ '^[a-z0-9]+(-[a-z0-9]+)*$');

-- Makes the address from the name, with a number behind it when another entry of that kind has it
CREATE FUNCTION private.set_tool_page() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = ''
AS $$
DECLARE
  base TEXT := btrim(regexp_replace(lower(left(NEW.name, 80)), '[^a-z0-9]+', '-', 'g'), '-');
  number INTEGER := 1;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.page := coalesce(NEW.page, OLD.page);
  END IF;
  -- A name without any Latin letter
  IF base = '' THEN base := 'entry'; END IF;
  IF NEW.page IS NULL THEN NEW.page := base; END IF;
  base := NEW.page;
  WHILE EXISTS (SELECT 1 FROM public.ai_tools WHERE kind = NEW.kind AND page = NEW.page AND id <> NEW.id) LOOP
    number := number + 1;
    NEW.page := base || '-' || number;
  END LOOP;
  RETURN NEW;
END;
$$;
CREATE TRIGGER set_ai_tools_page
BEFORE INSERT OR UPDATE OF kind, page ON public.ai_tools
FOR EACH ROW EXECUTE FUNCTION private.set_tool_page();

-- One after the other, because each one looks at the addresses before it. That is no change of the entry
ALTER TABLE public.ai_tools DISABLE TRIGGER update_ai_tools_updated_at;
DO $$
DECLARE tool UUID;
BEGIN
  FOR tool IN SELECT id FROM public.ai_tools ORDER BY created_at, id LOOP
    UPDATE public.ai_tools SET page = NULL WHERE id = tool;
  END LOOP;
END;
$$;
ALTER TABLE public.ai_tools ENABLE TRIGGER update_ai_tools_updated_at;
ALTER TABLE public.ai_tools ALTER COLUMN page SET NOT NULL;
CREATE UNIQUE INDEX idx_ai_tools_page ON public.ai_tools (kind, page);

-- ---- Similar entries

CREATE INDEX idx_ai_tools_tags ON public.ai_tools USING gin (tags);

-- Entries of the same kind that share the category or a tag. Free ones come first among equals
CREATE FUNCTION public.similar_tools(for_id UUID, amount INTEGER DEFAULT 6) RETURNS SETOF public.ai_tools
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT other.*
  FROM public.ai_tools this
  JOIN public.ai_tools other ON other.kind = this.kind AND other.id <> this.id
    AND (other.category = this.category OR other.tags && this.tags)
  WHERE this.id = for_id
  ORDER BY
    (other.category = this.category) DESC,
    cardinality(ARRAY(SELECT unnest(other.tags) INTERSECT SELECT unnest(this.tags))) DESC,
    coalesce(other.pricing IN ('Free', 'Freemium', 'Free/Self-hosted'), FALSE) DESC,
    other.is_favorite DESC, other.name, other.id
  LIMIT least(greatest(amount, 1), 24);
$$;
REVOKE EXECUTE ON FUNCTION public.similar_tools(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.similar_tools(UUID, INTEGER) TO anon, authenticated, service_role;

-- ---- What the weekly check found

-- A table of its own, so that the job never touches what the admin approved
CREATE TABLE public.tool_checks (
  tool_id UUID PRIMARY KEY REFERENCES public.ai_tools(id) ON DELETE CASCADE,
  scanned_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  -- The known maker that the page belongs to. Empty when nobody confirmed who is behind it
  maker TEXT,
  -- Skills: whether it brings scripts. Empty when the files could not be read
  has_scripts BOOLEAN,
  warnings TEXT[] NOT NULL DEFAULT '{}',
  -- Changes with every file of a skill. The other one is what the admin has seen
  fingerprint TEXT,
  approved_fingerprint TEXT,
  changed BOOLEAN NOT NULL GENERATED ALWAYS AS (coalesce(fingerprint <> approved_fingerprint, FALSE)) STORED,
  -- How many checks in a row could not reach the link
  failures SMALLINT NOT NULL DEFAULT 0
);
ALTER TABLE public.tool_checks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read tool_checks" ON public.tool_checks FOR SELECT USING (TRUE);
CREATE POLICY "Only the admin can add tool_checks" ON public.tool_checks FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can approve tool_checks" ON public.tool_checks FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

REVOKE ALL ON public.tool_checks FROM anon, authenticated;
GRANT SELECT ON public.tool_checks TO anon, authenticated;
GRANT INSERT (tool_id, scanned_at, maker, has_scripts, warnings, fingerprint, approved_fingerprint),
  UPDATE (approved_fingerprint) ON public.tool_checks TO authenticated;
GRANT ALL ON public.tool_checks TO service_role;

-- Taking an entry off the list of updates means that somebody looked at it
CREATE FUNCTION private.approve_tool_check() RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  UPDATE public.tool_checks SET approved_fingerprint = fingerprint WHERE tool_id = OLD.tool_id AND changed;
  RETURN NULL;
END;
$$;
CREATE TRIGGER approve_tool_check
AFTER DELETE ON public.ai_tool_updates
FOR EACH ROW EXECUTE FUNCTION private.approve_tool_check();

-- ---- Notes from visitors

CREATE TABLE public.tool_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_id UUID NOT NULL REFERENCES public.ai_tools(id) ON DELETE CASCADE,
  sent_by UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL CHECK (reason IN ('link', 'price', 'setup', 'unsafe', 'other')),
  note TEXT CHECK (length(note) BETWEEN 1 AND 500),
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  -- One open report of an entry for each person
  UNIQUE (tool_id, sent_by)
);
CREATE INDEX idx_tool_reports_sent_by ON public.tool_reports (sent_by, sent_at);
ALTER TABLE public.tool_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "People can report as themselves" ON public.tool_reports FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = sent_by);
CREATE POLICY "Only the admin can read tool_reports" ON public.tool_reports FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can clear tool_reports" ON public.tool_reports FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

REVOKE ALL ON public.tool_reports FROM anon, authenticated;
GRANT INSERT (tool_id, reason, note), SELECT, DELETE ON public.tool_reports TO authenticated;
GRANT ALL ON public.tool_reports TO service_role;

-- Visitors suggest entries too. They can only fill in the basics, and always land under "Check first"
ALTER TABLE public.tool_suggestions ADD COLUMN sent_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
CREATE INDEX idx_tool_suggestions_sent_by ON public.tool_suggestions (sent_by, found_at) WHERE sent_by IS NOT NULL;

CREATE POLICY "People can suggest as themselves" ON public.tool_suggestions FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = sent_by
    AND verdict = 'check'
    AND signals = ARRAY['Suggested by a visitor']
    AND url = tool->>'url' AND url ~ '^https://[^\s''"<>]+$' AND length(url) <= 300
    AND tool - ARRAY['kind', 'name', 'description', 'url', 'category', 'tags', 'format'] = '{}'
    AND jsonb_typeof(tool->'name') = 'string' AND length(btrim(tool->>'name')) BETWEEN 2 AND 80
    AND jsonb_typeof(tool->'description') = 'string' AND length(btrim(tool->>'description')) BETWEEN 15 AND 300
    AND tool->>'category' = 'Other' AND tool->'tags' = '[]'
    AND tool->>'format' IS NOT DISTINCT FROM CASE tool->>'kind' WHEN 'skill' THEN 'Skill' END
  );
GRANT INSERT (url, tool, verdict, signals, sent_by) ON public.tool_suggestions TO authenticated;

-- Nobody can flood the admin. It counts rows that the sender is not allowed to read
CREATE FUNCTION private.limit_notes() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE sent BIGINT;
BEGIN
  IF TG_TABLE_NAME = 'tool_reports' THEN
    SELECT count(*) INTO sent FROM public.tool_reports WHERE sent_by = NEW.sent_by AND sent_at > now() - INTERVAL '1 day';
  ELSE
    SELECT count(*) INTO sent FROM public.tool_suggestions WHERE sent_by = NEW.sent_by AND found_at > now() - INTERVAL '1 day';
  END IF;
  IF sent >= 10 THEN
    RAISE EXCEPTION 'Too many notes in one day' USING ERRCODE = 'PT429';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION private.limit_notes(), private.set_tool_page(), private.approve_tool_check() FROM PUBLIC;
CREATE TRIGGER limit_tool_reports BEFORE INSERT ON public.tool_reports
FOR EACH ROW EXECUTE FUNCTION private.limit_notes();
CREATE TRIGGER limit_tool_suggestions BEFORE INSERT ON public.tool_suggestions
FOR EACH ROW WHEN (NEW.sent_by IS NOT NULL) EXECUTE FUNCTION private.limit_notes();

-- As before, and it also keeps what the job found out about the safety of an entry
CREATE OR REPLACE FUNCTION public.review_suggestions(add_ids UUID[], skip_ids UUID[]) RETURNS INTEGER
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
    RETURNING id, url, kind, address, command
  ), notes AS (
    -- What the job cannot find out joins the list of entries that need an update
    INSERT INTO public.ai_tool_updates (tool_id, note)
    SELECT id, CASE kind WHEN 'app' THEN 'The price is missing.' ELSE 'The setup is missing.' END
    FROM new_tools
    WHERE kind = 'app' OR (address IS NULL AND command IS NULL)
  ), checks AS (
    INSERT INTO public.tool_checks (tool_id, scanned_at, maker, has_scripts, warnings, fingerprint, approved_fingerprint)
    SELECT new_tools.id, suggestion.found_at, safety.maker, safety.has_scripts, coalesce(safety.warnings, '{}'),
      safety.fingerprint, safety.fingerprint
    FROM new_tools
    JOIN public.tool_suggestions suggestion ON suggestion.url = new_tools.url
    CROSS JOIN LATERAL jsonb_populate_record(NULL::public.tool_checks, suggestion.tool->'safety') AS safety
    WHERE suggestion.tool ? 'safety'
  )
  SELECT count(*) INTO added FROM new_tools;

  UPDATE public.tool_suggestions
  SET status = CASE WHEN id = ANY (add_ids) THEN 'added' ELSE 'skipped' END, reviewed_at = now()
  WHERE id = ANY (add_ids || skip_ids) AND status = 'waiting';
  RETURN added;
END;
$$;
