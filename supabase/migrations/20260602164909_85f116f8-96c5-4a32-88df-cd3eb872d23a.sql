CREATE TABLE public.social_links (
  id TEXT PRIMARY KEY,
  url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.social_links TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.social_links TO authenticated;
GRANT ALL ON public.social_links TO service_role;

ALTER TABLE public.social_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Social links are viewable by everyone"
  ON public.social_links FOR SELECT USING (true);

CREATE POLICY "Only site admin can insert social links"
  ON public.social_links FOR INSERT TO authenticated
  WITH CHECK ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my');

CREATE POLICY "Only site admin can update social links"
  ON public.social_links FOR UPDATE TO authenticated
  USING ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my')
  WITH CHECK ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my');

CREATE POLICY "Only site admin can delete social links"
  ON public.social_links FOR DELETE TO authenticated
  USING ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my');

INSERT INTO public.social_links (id, url) VALUES
  ('instagram', ''),
  ('facebook', ''),
  ('twitter', ''),
  ('linkedin', ''),
  ('email', '');
