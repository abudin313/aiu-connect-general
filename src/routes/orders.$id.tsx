import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Loader2, Send, ShoppingBag, Upload, X, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/orders/$id")({
  head: () => ({ meta: [{ title: "Order — AIU Connect" }] }),
  component: OrderDetailPage,
});

type OrderMessage = {
  id: string;
  order_id: string;
  sender_id: string;
  message: string | null;
  proof_image_url: string | null;
  created_at: string;
};

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  proof_submitted: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  confirmed: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
  cancelled: "bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-200",
};

function OrderDetailPage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);
  const [reply, setReply] = useState("");
  const [replyFile, setReplyFile] = useState<File | null>(null);
  const [replyPreview, setReplyPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  const { data: order, isLoading } = useQuery({
    queryKey: ["order", id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, product:products(id,title,price,images), buyer:profiles!orders_buyer_id_fkey(full_name,avatar_url), seller:profiles!orders_seller_id_fkey(full_name,avatar_url)")
        .eq("id", id)
        .maybeSingle();
      // Fallback if FK aliases aren't recognized — fetch separately
      if (error || !data) {
        const { data: o } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
        if (!o) return null;
        const [{ data: product }, { data: buyer }, { data: seller }] = await Promise.all([
          supabase.from("products").select("id,title,price,images").eq("id", o.product_id).maybeSingle(),
          supabase.from("profiles").select("full_name,avatar_url").eq("user_id", o.buyer_id).maybeSingle(),
          supabase.from("profiles").select("full_name,avatar_url").eq("user_id", o.seller_id).maybeSingle(),
        ]);
        return { ...o, product, buyer, seller };
      }
      return data;
    },
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["order-messages", id],
    enabled: !!order,
    queryFn: async () => {
      const { data } = await supabase
        .from("order_messages")
        .select("*")
        .eq("order_id", id)
        .order("created_at", { ascending: true });
      return (data ?? []) as OrderMessage[];
    },
  });

  useEffect(() => {
    if (!order) return;
    const ch = supabase
      .channel(`order-${id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "order_messages", filter: `order_id=eq.${id}` },
        () => qc.invalidateQueries({ queryKey: ["order-messages", id] }),
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${id}` },
        () => qc.invalidateQueries({ queryKey: ["order", id] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id, order, qc]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const onPickFile = (file: File | null) => {
    setReplyFile(file);
    if (replyPreview) URL.revokeObjectURL(replyPreview);
    setReplyPreview(file ? URL.createObjectURL(file) : null);
  };

  const sendReply = useMutation({
    mutationFn: async () => {
      if (!user || !order) return;
      if (!reply.trim() && !replyFile) throw new Error("Type a message or attach an image");
      let imageUrl: string | null = null;
      if (replyFile) {
        const ext = replyFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${order.id}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("payment-proofs")
          .upload(path, replyFile, { contentType: replyFile.type, upsert: false });
        if (upErr) throw upErr;
        const { data: signed } = await supabase.storage
          .from("payment-proofs")
          .createSignedUrl(path, 60 * 60 * 24 * 365);
        imageUrl = signed?.signedUrl ?? null;
      }
      const { error } = await supabase.from("order_messages").insert({
        order_id: order.id,
        sender_id: user.id,
        message: reply.trim() || null,
        proof_image_url: imageUrl,
      });
      if (error) throw error;

      // Notify the other party
      const otherUserId = user.id === order.buyer_id ? order.seller_id : order.buyer_id;
      const { data: me } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
      const senderName = me?.full_name ?? "Someone";
      const productTitle = (order as { product?: { title?: string } }).product?.title ?? "your order";
      await supabase.from("notifications").insert({
        user_id: otherUserId,
        type: "new_message",
        order_id: order.id,
        message: `${senderName} sent a new message about ${productTitle}`,
      });
    },
    onSuccess: () => {
      setReply("");
      onPickFile(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateStatus = useMutation({
    mutationFn: async (next: "confirmed" | "cancelled") => {
      if (!order || !user) return;
      const { error } = await supabase.from("orders").update({ status: next }).eq("id", order.id);
      if (error) throw error;
      const { data: me } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
      const sellerName = me?.full_name ?? "The seller";
      const productTitle = (order as { product?: { title?: string } }).product?.title ?? "the listing";
      const msg =
        next === "confirmed"
          ? `${sellerName} confirmed your payment for ${productTitle} ✅`
          : `${sellerName} cancelled your order for ${productTitle}. Please contact them for details.`;
      await supabase.from("notifications").insert({
        user_id: order.buyer_id,
        type: next === "confirmed" ? "order_confirmed" : "order_cancelled",
        order_id: order.id,
        message: msg,
      });
    },
    onSuccess: (_d, next) => {
      toast.success(next === "confirmed" ? "Payment confirmed" : "Order cancelled");
      qc.invalidateQueries({ queryKey: ["order", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading || isLoading) {
    return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  }
  if (!order || !user) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">Order not found or you don't have access.</p>
        <Button asChild className="mt-4"><Link to="/marketplace">Browse marketplace</Link></Button>
      </div>
    );
  }

  const isSeller = user.id === order.seller_id;
  const product = (order as { product?: { id: string; title: string; price: number; images: unknown } }).product;
  const buyer = (order as { buyer?: { full_name: string | null; avatar_url: string | null } }).buyer;
  const productImg = Array.isArray(product?.images) ? (product?.images?.[0] as string | undefined) : undefined;
  const buyerName = buyer?.full_name ?? "Buyer";

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 md:py-12">
      <Link to={isSeller ? "/my-sales" : "/my-orders"} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back
      </Link>

      {/* Order info */}
      <div className="glass rounded-3xl p-5 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-1 gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-muted">
              {productImg ? (
                <img src={productImg} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-muted-foreground"><ShoppingBag className="h-6 w-6" /></div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <Link to="/marketplace/$id" params={{ id: product?.id ?? "" }} className="hover:underline">
                <h1 className="font-display text-xl font-bold leading-tight md:text-2xl">{product?.title}</h1>
              </Link>
              <p className="mt-1 text-lg font-semibold text-primary">RM {Number(product?.price ?? 0).toFixed(2)}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Buyer: <span className="font-medium text-foreground">{buyerName}</span>
              </p>
              <span className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STATUS_STYLE[order.status] ?? ""}`}>
                {order.status.replace("_", " ")}
              </span>
            </div>
          </div>

          {isSeller && order.status !== "confirmed" && order.status !== "cancelled" && (
            <div className="flex shrink-0 flex-wrap gap-2">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" className="bg-emerald-600 text-white hover:bg-emerald-700"><Check className="h-4 w-4" /> Confirm payment</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirm payment received?</AlertDialogTitle>
                    <AlertDialogDescription>The buyer will be notified that you've confirmed.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => updateStatus.mutate("confirmed")}>Confirm</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="destructive"><XCircle className="h-4 w-4" /> Cancel order</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
                    <AlertDialogDescription>The buyer will be notified.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep</AlertDialogCancel>
                    <AlertDialogAction onClick={() => updateStatus.mutate("cancelled")}>Cancel order</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>
      </div>

      {/* Chat thread */}
      <div className="glass mt-6 flex h-[60vh] flex-col rounded-3xl">
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No messages yet</p>
          ) : (
            messages.map((m) => {
              const mine = m.sender_id === user.id;
              return (
                <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm ${mine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                    {m.message && <p className="whitespace-pre-wrap break-words">{m.message}</p>}
                    {m.proof_image_url && (
                      <a href={m.proof_image_url} target="_blank" rel="noreferrer" className="mt-2 block">
                        <img src={m.proof_image_url} alt="Attachment" className="max-h-64 rounded-xl object-contain" />
                      </a>
                    )}
                    <p className={`mt-1 text-[10px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
                      {new Date(m.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Reply */}
        {order.status !== "cancelled" && (
          <div className="border-t border-border p-3">
            {replyPreview && (
              <div className="relative mb-2 inline-block">
                <img src={replyPreview} alt="" className="max-h-32 rounded-lg border bg-muted object-contain" />
                <button
                  type="button"
                  onClick={() => onPickFile(null)}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-background/95 text-destructive shadow"
                  aria-label="Remove image"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-end gap-2">
              <label className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-border bg-muted/40 text-muted-foreground hover:bg-muted">
                <Upload className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <Textarea
                rows={1}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Type a message…"
                className="min-h-10 flex-1 resize-none"
                maxLength={2000}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendReply.mutate();
                  }
                }}
              />
              <Button
                size="icon"
                onClick={() => sendReply.mutate()}
                disabled={sendReply.isPending || (!reply.trim() && !replyFile)}
                aria-label="Send"
              >
                {sendReply.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
