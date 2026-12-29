-- Tables for Trove

-- Create ai_tools table
CREATE TABLE IF NOT EXISTS public.ai_tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kind TEXT NOT NULL DEFAULT 'app' CHECK (kind IN ('app', 'mcp', 'skill')),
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
  CONSTRAINT ai_tools_fields_match_kind CHECK (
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
  CONSTRAINT ai_tools_checked_has_source CHECK (num_nonnulls(checked_at, source_url) <> 1)
);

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

-- No insert/update/delete policies: only the server, using the service role key,
-- can change ai_tools. The admin API checks profiles.role before it does so.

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
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = id);

-- No insert/update policies on purpose: with one, any user could set their own
-- role to 'admin'. The trigger below creates profiles; roles are set in SQL.

-- Data API access. Row level security above still decides which rows are visible.
REVOKE ALL ON public.ai_tools, public.bookmarks, public.profiles FROM anon, authenticated;
GRANT SELECT ON public.ai_tools TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.bookmarks TO authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT ALL ON public.ai_tools, public.bookmarks, public.profiles TO service_role;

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
    SET email = EXCLUDED.email; -- Keep existing role if present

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

-- To make someone an admin, run this once after they have signed in:
--   UPDATE public.profiles SET role = 'admin' WHERE email = 'you@example.com';
