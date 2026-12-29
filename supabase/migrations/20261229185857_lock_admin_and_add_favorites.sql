-- Only the owner is an admin. The database works the role out from the email address, so no UPDATE can change it
ALTER TABLE public.profiles DROP COLUMN role;
ALTER TABLE public.profiles ADD COLUMN role TEXT NOT NULL
  GENERATED ALWAYS AS (CASE WHEN email = 'dev.thanmaisai@gmail.com' THEN 'admin' ELSE 'user' END) STORED;

-- The admin changes entries as the signed-in user, so the site needs no secret key for it
CREATE POLICY "Only the admin can add ai_tools" ON public.ai_tools FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can change ai_tools" ON public.ai_tools FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
CREATE POLICY "Only the admin can delete ai_tools" ON public.ai_tools FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
GRANT INSERT, UPDATE, DELETE ON public.ai_tools TO authenticated;

-- The developer's favorites. A "site" is any website, and shows among the favorites only
ALTER TABLE public.ai_tools ADD COLUMN is_favorite BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.ai_tools DROP CONSTRAINT ai_tools_kind_check;
ALTER TABLE public.ai_tools ADD CONSTRAINT ai_tools_kind_check CHECK (kind IN ('app', 'mcp', 'skill', 'site'));

-- A name, a description and a link are enough. The price or the setup can follow later
ALTER TABLE public.ai_tools DROP CONSTRAINT ai_tools_fields_match_kind;
ALTER TABLE public.ai_tools ADD CONSTRAINT ai_tools_fields_match_kind CHECK (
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
CREATE POLICY "Only the admin can use ai_tool_updates" ON public.ai_tool_updates FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles WHERE id = (SELECT auth.uid()) AND role = 'admin'));
REVOKE ALL ON public.ai_tool_updates FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_tool_updates TO authenticated;
GRANT ALL ON public.ai_tool_updates TO service_role;
