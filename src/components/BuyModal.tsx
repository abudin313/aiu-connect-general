import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Upload, X, Wallet, QrCode } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useNavigate } from "@tanstack/react-router";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: {
    id: string;
    title: string;
    price: number;
    user_id: string;
    payment_method?: string | null;
    payment_account?: string | null;
    payment_qr_url?: string | null;
  };
};

export function BuyModal({ open, onOpenChange, product }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [message, setMessage] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setMessage("");
      setProofFile(null);
      setProofPreview(null);
    }
  }, [open]);

  const hasListingPayment = !!(product.payment_method || product.payment_account || product.payment_qr_url);

  const { data: seller, isLoading: sellerLoading } = useQuery({
    queryKey: ["seller-payment", product.user_id],
    enabled: open && !hasListingPayment,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, payment_method, payment_account, payment_qr_url")
        .eq("user_id", product.user_id)
        .maybeSingle();
      return data;
    },
  });

  const pay = hasListingPayment
    ? { payment_method: product.payment_method, payment_account: product.payment_account, payment_qr_url: product.payment_qr_url }
    : { payment_method: seller?.payment_method, payment_account: seller?.payment_account, payment_qr_url: seller?.payment_qr_url };

  const onPickFile = (file: File | null) => {
    setProofFile(file);
    if (proofPreview) URL.revokeObjectURL(proofPreview);
    setProofPreview(file ? URL.createObjectURL(file) : null);
  };

  const submit = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in first");
      if (!proofFile) throw new Error("Upload a payment proof image");
      if (!/^image\/(jpe?g|png|webp)$/.test(proofFile.type)) {
        throw new Error("Proof must be a JPG, PNG, or WebP image");
      }
      if (proofFile.size > 10 * 1024 * 1024) {
        throw new Error("Image too large (max 10 MB)");
      }

      // 1. Create order
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert({
          product_id: product.id,
          buyer_id: user.id,
          seller_id: product.user_id,
          status: "proof_submitted",
        })
        .select("id")
        .single();
      if (orderErr) throw orderErr;

      // 2. Upload proof under <order_id>/<uuid>.<ext>
      const ext = proofFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${order.id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("payment-proofs")
        .upload(path, proofFile, { contentType: proofFile.type, upsert: false });
      if (upErr) throw upErr;

      // 3. Create signed URL (long-lived for the chat thread)
      const { data: signed } = await supabase.storage
        .from("payment-proofs")
        .createSignedUrl(path, 60 * 60 * 24 * 365);

      // 4. Insert first message
      const { error: msgErr } = await supabase.from("order_messages").insert({
        order_id: order.id,
        sender_id: user.id,
        message: message || null,
        proof_image_url: signed?.signedUrl ?? path,
      });
      if (msgErr) throw msgErr;

      // 5. Notify seller
      const { data: me } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", user.id)
        .maybeSingle();
      const buyerName = me?.full_name ?? "A buyer";
      await supabase.from("notifications").insert({
        user_id: product.user_id,
        type: "proof_submitted",
        order_id: order.id,
        message: `${buyerName} sent payment proof for your listing: ${product.title}`,
      });

      return order.id;
    },
    onSuccess: (orderId) => {
      toast.success("Proof sent! The seller will confirm your payment.");
      qc.invalidateQueries({ queryKey: ["my-orders"] });
      onOpenChange(false);
      navigate({ to: "/orders/$id", params: { id: orderId } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Complete your purchase</DialogTitle>
          <DialogDescription>
            Transfer to the seller, then upload your proof.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Seller payment details */}
          <div className="rounded-2xl border border-border bg-muted/40 p-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <Wallet className="h-3.5 w-3.5" /> Pay the seller
            </div>
            {sellerLoading ? (
              <p className="text-sm text-muted-foreground">Loading…</p>
            ) : pay.payment_method || pay.payment_account || pay.payment_qr_url ? (
              <div className="space-y-2 text-sm">
                {pay.payment_method && (
                  <p>
                    <span className="font-medium">Method:</span> {pay.payment_method}
                  </p>
                )}
                {pay.payment_account && (
                  <p className="break-all">
                    <span className="font-medium">Account:</span> {pay.payment_account}
                  </p>
                )}
                {pay.payment_qr_url && (
                  <div className="mt-2">
                    <div className="mb-1 flex items-center gap-1 text-xs text-muted-foreground">
                      <QrCode className="h-3 w-3" /> Scan QR
                    </div>
                    <img
                      src={pay.payment_qr_url}
                      alt="Payment QR"
                      className="h-40 w-40 rounded-xl border bg-white object-contain"
                    />
                  </div>
                )}
                <p className="pt-2 text-xs text-muted-foreground">
                  Amount: <span className="font-semibold text-foreground">RM {Number(product.price).toFixed(2)}</span>
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Seller hasn't set payment details. Send them a message below to coordinate.
              </p>
            )}
          </div>

          {/* Message */}
          <div>
            <label className="mb-1 block text-sm font-medium">Message to seller</label>
            <Textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Hi, I've transferred the payment! Please check."
              maxLength={1000}
            />
          </div>

          {/* Proof upload */}
          <div>
            <label className="mb-1 block text-sm font-medium">Upload payment proof</label>
            {proofPreview ? (
              <div className="relative inline-block">
                <img
                  src={proofPreview}
                  alt="Proof preview"
                  className="max-h-56 rounded-xl border bg-muted object-contain"
                />
                <button
                  type="button"
                  onClick={() => onPickFile(null)}
                  className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-background/95 text-destructive shadow"
                  aria-label="Remove image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border bg-muted/30 px-4 py-8 text-sm text-muted-foreground hover:bg-muted/50">
                <Upload className="h-5 w-5" />
                <span>Tap to upload a screenshot</span>
                <span className="text-xs">JPG, PNG, or WebP — max 10 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => onPickFile(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>

          <Button
            onClick={() => submit.mutate()}
            disabled={submit.isPending || !proofFile}
            variant="hero"
            className="w-full"
            size="lg"
          >
            {submit.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Send proof
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
