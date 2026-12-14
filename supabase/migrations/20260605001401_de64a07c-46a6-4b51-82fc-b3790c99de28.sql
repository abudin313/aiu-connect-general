-- Restrict SELECT to authenticated users on tables containing contact info or user data
DROP POLICY IF EXISTS "Courses are viewable by everyone" ON public.courses;
CREATE POLICY "Courses are viewable by authenticated users"
  ON public.courses FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Events are viewable by everyone" ON public.events;
CREATE POLICY "Events are viewable by authenticated users"
  ON public.events FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Products are viewable by everyone" ON public.products;
CREATE POLICY "Products are viewable by authenticated users"
  ON public.products FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Profiles are viewable by authenticated users"
  ON public.profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "RSVPs are viewable by everyone" ON public.rsvps;
CREATE POLICY "RSVPs are viewable by authenticated users"
  ON public.rsvps FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = rsvps.event_id AND e.user_id = auth.uid()));

DROP POLICY IF EXISTS "Course likes are viewable by everyone" ON public.course_likes;
CREATE POLICY "Course likes are viewable by authenticated users"
  ON public.course_likes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Course comments are viewable by everyone" ON public.course_comments;
CREATE POLICY "Course comments are viewable by authenticated users"
  ON public.course_comments FOR SELECT TO authenticated USING (true);

-- Revoke anon SELECT on these tables to enforce restriction at grant level too
REVOKE SELECT ON public.courses, public.events, public.products, public.profiles,
                 public.rsvps, public.course_likes, public.course_comments FROM anon;

-- Realtime channel authorization: only allow authenticated users to receive realtime messages
CREATE POLICY "Authenticated can read realtime messages"
  ON realtime.messages FOR SELECT TO authenticated USING (true);