import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Heart, MessageCircle, Trash2, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function ProductInteractions({ productId }: { productId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");

  const likesKey = ["product-likes", productId];
  const commentsKey = ["product-comments", productId];

  const { data: likes } = useQuery({
    queryKey: likesKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_likes")
        .select("user_id")
        .eq("product_id", productId);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: comments, isLoading: loadingComments } = useQuery({
    queryKey: commentsKey,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_comments")
        .select("id,user_id,content,created_at")
        .eq("product_id", productId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const ids = Array.from(new Set((data ?? []).map((c) => c.user_id)));
      if (ids.length === 0) return [];
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id,full_name,avatar_url")
        .in("user_id", ids);
      const map = new Map((profs ?? []).map((p) => [p.user_id, p]));
      return (data ?? []).map((c) => ({ ...c, profile: map.get(c.user_id) ?? null }));
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel(`product-rt-${productId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "product_likes", filter: `product_id=eq.${productId}` }, () => {
        qc.invalidateQueries({ queryKey: likesKey });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "product_comments", filter: `product_id=eq.${productId}` }, () => {
        qc.invalidateQueries({ queryKey: commentsKey });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const likeCount = likes?.length ?? 0;
  const liked = !!user && !!likes?.some((l) => l.user_id === user.id);

  const toggleLike = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to like listings");
      if (liked) {
        const { error } = await supabase
          .from("product_likes")
          .delete()
          .eq("product_id", productId)
          .eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("product_likes")
          .insert({ product_id: productId, user_id: user.id });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: likesKey }),
    onError: (e: Error) => toast.error(e.message),
  });

  const postComment = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to comment");
      const content = draft.trim();
      if (!content) throw new Error("Comment can't be empty");
      if (content.length > 2000) throw new Error("Comment too long");
      const { error } = await supabase
        .from("product_comments")
        .insert({ product_id: productId, user_id: user.id, content });
      if (error) throw error;
    },
    onSuccess: () => {
      setDraft("");
      qc.invalidateQueries({ queryKey: commentsKey });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteComment = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("product_comments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: commentsKey }),
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mt-8 border-t border-border pt-6">
      <div className="flex items-center gap-3">
        <Button
          variant={liked ? "hero" : "glass"}
          size="sm"
          onClick={() => toggleLike.mutate()}
          disabled={toggleLike.isPending}
        >
          <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
          {likeCount} {likeCount === 1 ? "Like" : "Likes"}
        </Button>
        <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <MessageCircle className="h-4 w-4" /> {comments?.length ?? 0} comments
        </span>
      </div>

      <div className="mt-6">
        <h3 className="font-display text-lg font-semibold">Comments</h3>
        {user ? (
          <div className="mt-3 space-y-2">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder="Ask the seller a question or share your thoughts…"
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{draft.length}/2000</span>
              <Button
                variant="hero"
                size="sm"
                onClick={() => postComment.mutate()}
                disabled={postComment.isPending || !draft.trim()}
              >
                {postComment.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Post
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-3 rounded-2xl border border-border bg-card/40 p-4 text-sm text-muted-foreground">
            <Link to="/login" className="text-primary hover:underline">Sign in</Link> to like and comment.
          </div>
        )}

        <ul className="mt-6 space-y-4">
          {loadingComments && <li className="text-sm text-muted-foreground">Loading comments…</li>}
          {!loadingComments && (comments?.length ?? 0) === 0 && (
            <li className="text-sm text-muted-foreground">Be the first to comment.</li>
          )}
          {comments?.map((c) => {
            const name = c.profile?.full_name ?? "AIU Student";
            const isMine = user?.id === c.user_id;
            return (
              <li key={c.id} className="flex gap-3">
                {c.profile?.avatar_url ? (
                  <img src={c.profile.avatar_url} alt={name} className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-primary text-sm font-bold text-primary-foreground">
                    {name.charAt(0)}
                  </div>
                )}
                <div className="flex-1 rounded-2xl bg-card/60 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <p className="text-sm font-semibold">{name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(c.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </p>
                    </div>
                    {isMine && (
                      <button
                        onClick={() => deleteComment.mutate(c.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{c.content}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
