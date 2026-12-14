-- Course likes
CREATE TABLE public.course_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (course_id, user_id)
);

GRANT SELECT ON public.course_likes TO anon;
GRANT SELECT, INSERT, DELETE ON public.course_likes TO authenticated;
GRANT ALL ON public.course_likes TO service_role;

ALTER TABLE public.course_likes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Course likes are viewable by everyone"
  ON public.course_likes FOR SELECT USING (true);

CREATE POLICY "Users can like courses"
  ON public.course_likes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike their own likes"
  ON public.course_likes FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_course_likes_course ON public.course_likes(course_id);

-- Course comments
CREATE TABLE public.course_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.course_comments TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_comments TO authenticated;
GRANT ALL ON public.course_comments TO service_role;

ALTER TABLE public.course_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Course comments are viewable by everyone"
  ON public.course_comments FOR SELECT USING (true);

CREATE POLICY "Users can post their own comments"
  ON public.course_comments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can edit their own comments"
  ON public.course_comments FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
  ON public.course_comments FOR DELETE
  USING (auth.uid() = user_id);

CREATE INDEX idx_course_comments_course ON public.course_comments(course_id, created_at DESC);

CREATE TRIGGER update_course_comments_updated_at
  BEFORE UPDATE ON public.course_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_comments;