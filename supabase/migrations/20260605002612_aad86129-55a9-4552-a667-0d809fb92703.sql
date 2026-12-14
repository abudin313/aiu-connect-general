CREATE TABLE public.product_likes (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_likes TO authenticated;
GRANT ALL ON public.product_likes TO service_role;
ALTER TABLE public.product_likes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Product likes viewable by authenticated"
  ON public.product_likes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can like products"
  ON public.product_likes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can unlike their own likes"
  ON public.product_likes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE public.product_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_comments TO authenticated;
GRANT ALL ON public.product_comments TO service_role;
ALTER TABLE public.product_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Product comments viewable by authenticated"
  ON public.product_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can post their own product comments"
  ON public.product_comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can edit their own product comments"
  ON public.product_comments FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own product comments"
  ON public.product_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TRIGGER update_product_comments_updated_at
  BEFORE UPDATE ON public.product_comments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.product_likes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.product_comments;