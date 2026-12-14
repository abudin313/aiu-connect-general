
-- Course lessons (locked content)
CREATE TABLE public.course_lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX course_lessons_course_id_idx ON public.course_lessons(course_id, position);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_lessons TO authenticated;
GRANT ALL ON public.course_lessons TO service_role;

ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;

-- Course enrollments
CREATE TABLE public.course_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  instructor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'proof_submitted',
  payment_proof_url TEXT,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(course_id, student_id)
);
CREATE INDEX course_enrollments_course_idx ON public.course_enrollments(course_id);
CREATE INDEX course_enrollments_student_idx ON public.course_enrollments(student_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_enrollments TO authenticated;
GRANT ALL ON public.course_enrollments TO service_role;

ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;

-- Helper: is user approved-enrolled in course? (SECURITY DEFINER to avoid recursion)
CREATE OR REPLACE FUNCTION public.is_enrolled(_course_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_enrollments
    WHERE course_id = _course_id AND student_id = _user_id AND status = 'approved'
  );
$$;

-- Helper: is course free?
CREATE OR REPLACE FUNCTION public.is_course_free(_course_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.courses WHERE id = _course_id AND price = 0);
$$;

-- Helper: is user the course owner?
CREATE OR REPLACE FUNCTION public.is_course_owner(_course_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.courses WHERE id = _course_id AND user_id = _user_id);
$$;

-- Lesson policies
CREATE POLICY "Owner manages lessons" ON public.course_lessons
  FOR ALL TO authenticated
  USING (public.is_course_owner(course_id, auth.uid()))
  WITH CHECK (public.is_course_owner(course_id, auth.uid()));

CREATE POLICY "Enrolled or free access to lessons" ON public.course_lessons
  FOR SELECT TO authenticated
  USING (
    public.is_course_owner(course_id, auth.uid())
    OR public.is_course_free(course_id)
    OR public.is_enrolled(course_id, auth.uid())
  );

-- Enrollment policies
CREATE POLICY "Student sees own enrollment" ON public.course_enrollments
  FOR SELECT TO authenticated
  USING (auth.uid() = student_id OR auth.uid() = instructor_id);

CREATE POLICY "Student creates own enrollment" ON public.course_enrollments
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = student_id AND public.is_course_owner(course_id, instructor_id));

CREATE POLICY "Instructor updates enrollment status" ON public.course_enrollments
  FOR UPDATE TO authenticated
  USING (auth.uid() = instructor_id)
  WITH CHECK (auth.uid() = instructor_id);

CREATE POLICY "Instructor or student deletes enrollment" ON public.course_enrollments
  FOR DELETE TO authenticated
  USING (auth.uid() = instructor_id OR auth.uid() = student_id);

-- Updated-at triggers
CREATE TRIGGER course_lessons_updated_at
  BEFORE UPDATE ON public.course_lessons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER course_enrollments_updated_at
  BEFORE UPDATE ON public.course_enrollments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_lessons;
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_enrollments;
