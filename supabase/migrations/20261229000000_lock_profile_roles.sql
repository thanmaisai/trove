-- For databases created from the earlier schema.sql. New databases do not need it.

-- These let any signed-in user set their own role to 'admin'
DROP POLICY IF EXISTS "Users can upsert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Admin writes go through the server's service role key instead
DROP POLICY IF EXISTS "Authenticated users with permissions can insert ai_tools" ON public.ai_tools;
DROP POLICY IF EXISTS "Authenticated users with permissions can update ai_tools" ON public.ai_tools;
DROP POLICY IF EXISTS "Authenticated users with permissions can delete ai_tools" ON public.ai_tools;

-- New users always start as 'user'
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

-- Anyone could have made themselves an admin before this ran, so check who is one:
--   SELECT id, email, role FROM public.profiles WHERE role = 'admin';
