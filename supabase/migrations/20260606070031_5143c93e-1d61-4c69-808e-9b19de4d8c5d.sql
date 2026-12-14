-- Roll back previous changes
DROP VIEW IF EXISTS public.public_profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

-- Restore broad SELECT policy (needed for displaying author names/avatars in comments, listings, etc.)
CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- Revoke column-level access to sensitive student_id from regular roles.
-- service_role bypasses RLS and column privileges, so admin server functions are unaffected.
REVOKE SELECT (student_id) ON public.profiles FROM anon, authenticated, PUBLIC;

-- Provide a security-definer RPC so a signed-in user can still read their own student_id.
CREATE OR REPLACE FUNCTION public.get_my_profile()
RETURNS public.profiles
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_my_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_profile() TO authenticated;
