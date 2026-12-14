CREATE TABLE public.contact_info (
  id TEXT NOT NULL PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.contact_info TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.contact_info TO authenticated;
GRANT ALL ON public.contact_info TO service_role;

ALTER TABLE public.contact_info ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Contact info viewable by everyone" ON public.contact_info FOR SELECT USING (true);
CREATE POLICY "Only site admin can insert contact info" ON public.contact_info FOR INSERT TO authenticated WITH CHECK ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my');
CREATE POLICY "Only site admin can update contact info" ON public.contact_info FOR UPDATE TO authenticated USING ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my') WITH CHECK ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my');
CREATE POLICY "Only site admin can delete contact info" ON public.contact_info FOR DELETE TO authenticated USING ((auth.jwt() ->> 'email') = 'aiu25102048@student.aiu.edu.my');

INSERT INTO public.contact_info (id, value) VALUES
  ('email', 'hello@aiu.edu.my'),
  ('phone', '+60 4 914 3000'),
  ('address', 'Jalan Tun Abdul Razak, 05200 Alor Setar, Kedah, Malaysia')
ON CONFLICT (id) DO NOTHING;