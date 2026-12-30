-- Tables for Trove

-- Create ai_tools table
CREATE TABLE IF NOT EXISTS public.ai_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL DEFAULT 'app' CHECK (kind IN ('app', 'mcp', 'skill', 'site')),
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  -- Empty for prompts
  url TEXT UNIQUE,
  category TEXT NOT NULL,
  tags TEXT[] NOT NULL,
  -- Only for apps
  pricing TEXT,
  image TEXT,
  features TEXT[],
  favicon TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- Who makes the MCP server or skill
  author TEXT,
  -- Skills: a prompt to copy, or a skill to install
  format TEXT CHECK (format IN ('Prompt', 'Skill')),
  prompt TEXT,
  -- MCP servers: the short name in setup commands, then an address (online) or a command (on your computer).
  -- Installable skills use the command as well
  slug TEXT CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  address TEXT CHECK (address ~ '^https://[^\s''"]+$'),
  command TEXT CHECK (command !~ '[\n\r''"]'),
  -- The account needed, for example "your GitHub account". Empty when none is needed
  sign_in TEXT,
  -- Page to create a token on, for servers that cannot sign people in from Claude Code and Cursor
  token_url TEXT CHECK (token_url ~ '^https://'),
  -- Apps
  price_note TEXT,
  student_offer TEXT,
  -- When somebody last compared the entry with the official page, and which page that was
  source_url TEXT,
  checked_at DATE,
  -- The developer's favorites. A "site" is any website, and shows among the favorites only
  is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
  -- A name, a description and a link are enough. The price or the setup can follow later
  CONSTRAINT ai_tools_fields_match_kind CHECK (
    CASE kind
      WHEN 'app' THEN url IS NOT NULL
      WHEN 'mcp' THEN url IS NOT NULL
        AND num_nonnulls(address, command) <= 1
        AND (slug IS NOT NULL OR num_nonnulls(address, command) = 0)
      WHEN 'site' THEN url IS NOT NULL AND is_favorite
      ELSE CASE format
        WHEN 'Prompt' THEN prompt IS NOT NULL
        WHEN 'Skill' THEN url IS NOT NULL
        ELSE FALSE
      END
    END
  ),
  CONSTRAINT ai_tools_checked_has_source CHECK (num_nonnulls(checked_at, source_url) <> 1)
);

-- Entries to complete later. A table of its own, because everybody can read ai_tools
CREATE TABLE public.ai_tool_updates (
  tool_id UUID PRIMARY KEY REFERENCES public.ai_tools(id) ON DELETE CASCADE,
  note TEXT,
  requested_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
COMMENT ON TABLE public.ai_tool_updates IS
  'Entries of ai_tools that still need details. Look each one up on its official page, fill in ai_tools, then delete its row here. The note says what is missing.';
ALTER TABLE public.ai_tool_updates ENABLE ROW LEVEL SECURITY;

-- Create bookmarks table
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tool_id UUID NOT NULL REFERENCES public.ai_tools(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, tool_id)
);

-- Create indexes for better performance
-- (those of ai_tools are at the end of this file)
CREATE INDEX IF NOT EXISTS idx_bookmarks_tool_id ON public.bookmarks(tool_id);

-- Set up Row Level Security (RLS)
-- Enable RLS on tables
ALTER TABLE public.ai_tools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;

-- Create policies for ai_tools
-- Anyone can read ai_tools
CREATE POLICY "Anyone can read ai_tools"
  ON public.ai_tools
  FOR SELECT
  USING (true);

-- The policies that let the admin change ai_tools follow the profiles table below.

-- Create policies for bookmarks
-- Users can read their own bookmarks
CREATE POLICY "Users can read their own bookmarks"
  ON public.bookmarks
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Users can insert their own bookmarks
CREATE POLICY "Users can insert their own bookmarks"
  ON public.bookmarks
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Users can delete their own bookmarks
CREATE POLICY "Users can delete their own bookmarks"
  ON public.bookmarks
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Profiles table for roles and metadata
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  -- Only the owner is an admin. The role is worked out from the email address, so no UPDATE can change it
  role TEXT NOT NULL
    GENERATED ALWAYS AS (CASE WHEN email = 'dev.thanmaisai@gmail.com' THEN 'admin' ELSE 'user' END) STORED,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- No insert/update policies on purpose: with one, any user could change their own
-- email address, which decides the role. The trigger below creates profiles.

-- The admin changes entries as the signed-in user, so the site needs no secret key for it
CREATE POLICY "Only the admin can add ai_tools" ON public.ai_tools FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can change ai_tools" ON public.ai_tools FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can delete ai_tools" ON public.ai_tools FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can use ai_tool_updates" ON public.ai_tool_updates FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));

-- Data API access. Row level security above still decides which rows are visible.
REVOKE ALL ON public.ai_tools, public.ai_tool_updates, public.bookmarks, public.profiles FROM anon, authenticated;
GRANT SELECT ON public.ai_tools TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.ai_tools TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_tool_updates TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.bookmarks TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.ai_tools, public.ai_tool_updates, public.bookmarks, public.profiles TO service_role;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = pg_catalog.now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_ai_tools_updated_at
BEFORE UPDATE ON public.ai_tools
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();


-- Automatically create a profile row when a new auth user is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email;

  RETURN NEW;
END;
$$;

-- Only the trigger may run it, not API callers
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- Ensure trigger exists on auth.users to call the function after a new user is inserted
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

-- One-time backfill for existing users missing a profile
INSERT INTO public.profiles (id, email)
SELECT u.id, u.email
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL;

-- Search, filters, counts and paging for a directory of 100,000 entries and more.
-- The site asks for one page at a time and never loads the whole table.

-- Helpers live here, because the Data API offers everything in public to the whole web
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

-- Every word of an entry that a search can find. Signs become spaces, so "node.js" is found by "node" and by "js"
CREATE FUNCTION private.tool_words(
  kind TEXT, name TEXT, description TEXT, category TEXT, author TEXT, format TEXT, tags TEXT[]
) RETURNS TSVECTOR
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = ''
AS $$
  SELECT to_tsvector('pg_catalog.simple', regexp_replace(lower(concat_ws(' ',
    name, description, category, author, format, array_to_string(tags, ' '),
    -- Not for apps, because the word would match every one of them
    CASE kind WHEN 'mcp' THEN 'mcp server servers' WHEN 'skill' THEN 'skill skills' END
  )), '[^[:alnum:]]+', ' ', 'g'))
  -- The ends of every word in the name, so "gpt" finds ChatGPT
  || array_to_tsvector(ARRAY(
    SELECT DISTINCT substr(word, start)
    FROM regexp_split_to_table(left(lower(name), 200), '[^[:alnum:]]+') AS word,
      generate_series(2, length(word) - 2) AS start
  ));
$$;

-- Stored, because working the words out again for every match made a search for a common word take seconds
ALTER TABLE public.ai_tools ADD COLUMN search_words TSVECTOR
  GENERATED ALWAYS AS (private.tool_words(kind, name, description, category, author, format, tags)) STORED;

-- The conditions of a query as SQL. %L quotes every value, so nothing a visitor types can run.
-- Keys, all optional: kind, category, search, favorites, needs_update, everything,
-- prices (list), student, runs (online or local), account (none), format
CREATE FUNCTION private.tool_conditions(query JSONB) RETURNS TEXT
LANGUAGE plpgsql STABLE SET search_path = ''
AS $$
DECLARE
  conditions TEXT[] := ARRAY['true'];
  search TEXT := left(lower(btrim(coalesce(query->>'search', ''))), 100);
  words TEXT;
BEGIN
  IF query->>'kind' IS NOT NULL THEN
    conditions := conditions || format('kind = %L', query->>'kind');
  ELSIF NOT (query ? 'favorites' OR query ? 'everything') THEN
    -- Websites are no part of the directory, only of the favorites
    conditions := conditions || 'kind IN (''app'', ''mcp'', ''skill'')'::TEXT;
  END IF;
  IF query->>'category' <> '' THEN
    conditions := conditions || format('category = %L', query->>'category');
  END IF;
  IF query ? 'favorites' THEN
    conditions := conditions || 'is_favorite'::TEXT;
  END IF;
  IF query ? 'needs_update' THEN
    conditions := conditions || 'id IN (SELECT tool_id FROM public.ai_tool_updates)'::TEXT;
  END IF;

  IF query ? 'prices' THEN
    conditions := conditions || format(
      'pricing = ANY (%L::TEXT[])', ARRAY(SELECT jsonb_array_elements_text(query->'prices'))
    );
  END IF;
  IF query ? 'student' THEN
    conditions := conditions || 'student_offer IS NOT NULL'::TEXT;
  END IF;
  IF query->>'runs' = 'online' THEN
    conditions := conditions || 'address IS NOT NULL'::TEXT;
  ELSIF query->>'runs' = 'local' THEN
    conditions := conditions || 'command IS NOT NULL'::TEXT;
  END IF;
  IF query ? 'account' THEN
    -- An entry without a setup says nothing about accounts either
    conditions := conditions || 'sign_in IS NULL AND (address IS NOT NULL OR command IS NOT NULL)'::TEXT;
  END IF;
  IF query->>'format' IS NOT NULL THEN
    conditions := conditions || format('format = %L', query->>'format');
  END IF;

  IF search <> '' THEN
    -- Every word has to start a word of the entry
    SELECT string_agg(quote_literal(word) || ':*', ' & ') INTO words
    FROM regexp_split_to_table(search, '[^[:alnum:]]+') AS word WHERE word <> '';
    conditions := conditions || format('search_words @@ %L::TSQUERY', coalesce(words, ''));
  END IF;

  RETURN array_to_string(conditions, ' AND ');
END;
$$;

-- One page of entries. The next page starts after the last entry of this one instead of counting from
-- the top, so page 5,000 is as fast as page 1. Searches show the best names first, everything else goes
-- by name, or by date for sort = newest. after_value is the name of that last entry, or its date.
CREATE FUNCTION public.search_tools(
  query JSONB DEFAULT '{}', after_value TEXT DEFAULT NULL, after_id UUID DEFAULT NULL, page_size INTEGER DEFAULT 20
) RETURNS SETOF public.ai_tools
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  search TEXT := left(lower(btrim(coalesce(query->>'search', ''))), 100);
  pattern TEXT := replace(replace(replace(search, '\', '\\'), '%', '\%'), '_', '\_');
  place TEXT := 'name, id';
  direction TEXT := '>';
  start TEXT := '%L::TEXT, %L::UUID';
  rank TEXT;
BEGIN
  IF search <> '' THEN
    rank := format(
      'CASE WHEN lower(name) = %L THEN 0 WHEN lower(name) LIKE %L THEN 1 WHEN lower(name) LIKE %L THEN 2 ELSE 3 END',
      search, pattern || '%', '%' || pattern || '%'
    );
  ELSIF query->>'sort' = 'newest' THEN
    place := 'created_at DESC, id DESC';
    direction := '<';
    start := '%L::TIMESTAMPTZ, %L::UUID';
  END IF;

  RETURN QUERY EXECUTE concat(
    'SELECT * FROM public.ai_tools WHERE ', private.tool_conditions(query),
    CASE
      WHEN after_id IS NULL THEN ''
      WHEN rank IS NULL THEN
        format(' AND (%s) %s (', replace(place, ' DESC', ''), direction) || format(start, after_value, after_id) || ')'
      ELSE
        format(' AND (%s, name, id) > ((SELECT %s FROM (SELECT %L::TEXT AS name) AS last), ', rank, rank, after_value)
          || format(start, after_value, after_id) || ')'
    END,
    ' ORDER BY ', rank || ', ', place,
    ' LIMIT ', least(greatest(page_size, 1), 100)
  );
END;
$$;

-- How many entries of each kind match a query
CREATE FUNCTION public.count_tools(query JSONB DEFAULT '{}')
RETURNS TABLE (kind TEXT, total BIGINT)
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = ''
AS $$
BEGIN
  RETURN QUERY EXECUTE
    'SELECT kind, count(*) FROM public.ai_tools WHERE ' || private.tool_conditions(query) || ' GROUP BY kind';
END;
$$;

-- What a kind can be filtered by. Rows with a category count its entries. The other rows are one
-- example of every mix of price, setup and format, which is enough to know which filters find something
CREATE FUNCTION public.tool_facets(for_kind TEXT)
RETURNS TABLE (
  category TEXT, pricing TEXT, format TEXT, student_offer TEXT, address TEXT, command TEXT, sign_in TEXT, total BIGINT
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$
  SELECT t.category, t.pricing, t.format, min(t.student_offer), min(t.address), min(t.command), min(t.sign_in), count(*)
  FROM public.ai_tools t
  WHERE t.kind = for_kind
  GROUP BY GROUPING SETS (
    (t.category),
    (t.pricing, t.format, t.student_offer IS NULL, t.address IS NULL, t.command IS NULL, t.sign_in IS NULL)
  );
$$;

REVOKE EXECUTE ON FUNCTION
  private.tool_words(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[]), private.tool_conditions(JSONB),
  public.search_tools(JSONB, TEXT, UUID, INTEGER), public.count_tools(JSONB), public.tool_facets(TEXT)
  FROM PUBLIC;
GRANT EXECUTE ON FUNCTION
  private.tool_words(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT[]), private.tool_conditions(JSONB),
  public.search_tools(JSONB, TEXT, UUID, INTEGER), public.count_tools(JSONB), public.tool_facets(TEXT)
  TO anon, authenticated, service_role;

CREATE INDEX idx_ai_tools_words ON public.ai_tools USING gin (search_words);
CREATE INDEX idx_ai_tools_by_name ON public.ai_tools (kind, name, id);
CREATE INDEX idx_ai_tools_by_category ON public.ai_tools (kind, category, name, id);
CREATE INDEX idx_ai_tools_newest ON public.ai_tools (created_at DESC, id DESC);
CREATE INDEX idx_ai_tools_newest_by_kind ON public.ai_tools (kind, created_at DESC, id DESC);
CREATE INDEX idx_ai_tools_newest_by_category ON public.ai_tools (kind, category, created_at DESC, id DESC);
CREATE INDEX idx_ai_tools_favorites ON public.ai_tools (name, id) WHERE is_favorite;
CREATE INDEX idx_ai_tools_student ON public.ai_tools (kind, name, id) WHERE student_offer IS NOT NULL;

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

-- Similar entries, safety checks, and notes from visitors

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
REVOKE EXECUTE ON FUNCTION private.limit_notes(), private.approve_tool_check() FROM PUBLIC;
CREATE TRIGGER limit_tool_reports BEFORE INSERT ON public.tool_reports
FOR EACH ROW EXECUTE FUNCTION private.limit_notes();
CREATE TRIGGER limit_tool_suggestions BEFORE INSERT ON public.tool_suggestions
FOR EACH ROW WHEN (NEW.sent_by IS NOT NULL) EXECUTE FUNCTION private.limit_notes();

-- Publishes some suggestions and drops others, all in one go. Returns how many entries are new.
-- It runs as the person who calls it, so the policies of every table still decide.
-- It also keeps what the job found out about the safety of an entry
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
REVOKE EXECUTE ON FUNCTION public.review_suggestions(UUID[], UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_suggestions(UUID[], UUID[]) TO authenticated;
