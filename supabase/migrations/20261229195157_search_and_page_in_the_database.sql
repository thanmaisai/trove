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

-- Paging by date would skip entries without one
UPDATE public.ai_tools SET created_at = now() WHERE created_at IS NULL;
ALTER TABLE public.ai_tools ALTER COLUMN created_at SET NOT NULL;

CREATE INDEX idx_ai_tools_words ON public.ai_tools USING gin (search_words);
CREATE INDEX idx_ai_tools_by_name ON public.ai_tools (kind, name, id);
CREATE INDEX idx_ai_tools_by_category ON public.ai_tools (kind, category, name, id);
CREATE INDEX idx_ai_tools_newest ON public.ai_tools (created_at DESC, id DESC);
CREATE INDEX idx_ai_tools_favorites ON public.ai_tools (name, id) WHERE is_favorite;
CREATE INDEX idx_ai_tools_student ON public.ai_tools (kind, name, id) WHERE student_offer IS NOT NULL;

-- The indexes above, and the one behind UNIQUE (user_id, tool_id), do the work of these
DROP INDEX IF EXISTS public.idx_ai_tools_category, public.idx_ai_tools_kind_name, public.idx_bookmarks_user_id;
