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
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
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
CREATE INDEX IF NOT EXISTS idx_ai_tools_category ON public.ai_tools(category);
CREATE INDEX IF NOT EXISTS idx_ai_tools_kind_name ON public.ai_tools(kind, name);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user_id ON public.bookmarks(user_id);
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
