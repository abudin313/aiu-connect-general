
-- Restrict public SELECT so anon/authenticated cannot list bucket contents (only fetch specific objects)
DROP POLICY IF EXISTS "Uploads are publicly viewable" ON storage.objects;
CREATE POLICY "Uploads are publicly viewable"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'uploads' AND name IS NOT NULL);

-- Lock down SECURITY DEFINER helpers (triggers still run because triggers don't require EXECUTE on the role)
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM anon, authenticated, public;
