
-- Make courses, events, products publicly viewable (including likes/comments counts)
DROP POLICY IF EXISTS "Courses are viewable by authenticated users" ON public.courses;
DROP POLICY IF EXISTS "Events are viewable by authenticated users" ON public.events;
DROP POLICY IF EXISTS "Products are viewable by authenticated users" ON public.products;
DROP POLICY IF EXISTS "Course likes are viewable by authenticated users" ON public.course_likes;
DROP POLICY IF EXISTS "Course comments are viewable by authenticated users" ON public.course_comments;
DROP POLICY IF EXISTS "Product likes viewable by authenticated" ON public.product_likes;
DROP POLICY IF EXISTS "Product comments viewable by authenticated" ON public.product_comments;

CREATE POLICY "Courses are publicly viewable" ON public.courses FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Events are publicly viewable" ON public.events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Products are publicly viewable" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Course likes publicly viewable" ON public.course_likes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Course comments publicly viewable" ON public.course_comments FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Product likes publicly viewable" ON public.product_likes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Product comments publicly viewable" ON public.product_comments FOR SELECT TO anon, authenticated USING (true);

GRANT SELECT ON public.courses TO anon;
GRANT SELECT ON public.events TO anon;
GRANT SELECT ON public.products TO anon;
GRANT SELECT ON public.course_likes TO anon;
GRANT SELECT ON public.course_comments TO anon;
GRANT SELECT ON public.product_likes TO anon;
GRANT SELECT ON public.product_comments TO anon;
