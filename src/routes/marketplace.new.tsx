import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { uploadToBucket } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FileDrop, Select } from "./courses.new";
import { PostingGuard } from "@/components/PostingGuard";

export const Route = createFileRoute("/marketplace/new")({
  head: () => ({ meta: [{ title: "List a Product — AIU Connect" }] }),
  component: () => (
    <PostingGuard>
      <NewProductPage />
    </PostingGuard>
  ),
});

const CATEGORIES = ["Books", "Electronics", "Clothing", "Food", "Services", "Other"];
const CONDITIONS = ["New", "Like new", "Good", "Fair", "Used"];
const PAYMENT_METHODS = ["Bank transfer", "Touch 'n Go eWallet", "DuitNow", "Cash on meet-up", "Other"];

function NewProductPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: CATEGORIES[0],
    description: "",
    price: 0,
    condition: CONDITIONS[2],
    contact: "",
    images: [] as string[],
    payment_method: PAYMENT_METHODS[0],
    payment_account: "",
    payment_qr_url: "",
  });
  const [qrUploading, setQrUploading] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const uploadQr = async (file: File) => {
    if (!user) return;
    setQrUploading(true);
    try {
      const url = await uploadToBucket(file, user.id, "payment-qr");
      set("payment_qr_url", url);
      toast.success("QR uploaded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setQrUploading(false);
    }
  };

  const addImage = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const url = await uploadToBucket(file, user.id, "products");
      set("images", [...form.images, url]);
      toast.success("Image added");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.title) return toast.error("Title required");
    setSaving(true);
    const { data, error } = await supabase
      .from("products")
      .insert({
        user_id: user.id,
        title: form.title,
        category: form.category,
        description: form.description || null,
        price: Number(form.price) || 0,
        condition: form.condition,
        contact: form.contact || null,
        images: form.images,
        payment_method: form.payment_method || null,
        payment_account: form.payment_account || null,
        payment_qr_url: form.payment_qr_url || null,
      })
      .select("id")
      .single();
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Listed! 🎉");
    navigate({ to: "/marketplace/$id", params: { id: data!.id } });
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 md:py-16">
      <button onClick={() => navigate({ to: "/marketplace" })} className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to marketplace
      </button>
      <h1 className="font-display text-3xl font-bold md:text-4xl">List a product</h1>
      <p className="mt-1 text-muted-foreground">Sell to fellow AIU students.</p>

      <form onSubmit={submit} className="glass mt-6 space-y-5 rounded-3xl p-6 md:p-8">
        <Field label="Title"><Input required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. MacBook Air M1" /></Field>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Category"><Select value={form.category} onChange={(v) => set("category", v)} options={CATEGORIES} /></Field>
          <Field label="Condition"><Select value={form.condition} onChange={(v) => set("condition", v)} options={CONDITIONS} /></Field>
          <Field label="Price (RM)"><Input type="number" min={0} value={form.price} onChange={(e) => set("price", Number(e.target.value))} /></Field>
        </div>
        <Field label="Description"><Textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="Tell buyers what they need to know" /></Field>
        <Field label={`Photos (${form.images.length})`}>
          <div className="grid grid-cols-3 gap-3 md:grid-cols-4">
            {form.images.map((src) => (
              <div key={src} className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                <img src={src} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => set("images", form.images.filter((s) => s !== src))}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-background/90 text-destructive shadow"
                  aria-label="Remove"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
            <FileDrop accept="image/*" onFile={addImage} loading={uploading} hint="Add photo" />
          </div>
        </Field>
        <Field label="Contact (phone / WhatsApp)"><Input value={form.contact} onChange={(e) => set("contact", e.target.value)} placeholder="+60…" /></Field>

        <div className="border-t border-border pt-5">
          <h2 className="font-display text-lg font-semibold">Payment for this listing</h2>
          <p className="text-xs text-muted-foreground">How buyers will pay you. Shown in the Buy modal. Leave blank to use your profile defaults.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Payment method"><Select value={form.payment_method} onChange={(v) => set("payment_method", v)} options={PAYMENT_METHODS} /></Field>
            <Field label="Account / number"><Input value={form.payment_account} onChange={(e) => set("payment_account", e.target.value)} placeholder="e.g. TNG 0123456789 — Ali / Maybank 1234567890" /></Field>
          </div>
          <div className="mt-4">
            <Field label="QR code (TNG / DuitNow — optional)">
              <div className="w-48">
                <FileDrop accept="image/*" preview={form.payment_qr_url} onFile={uploadQr} loading={qrUploading} hint="Upload QR image" />
              </div>
            </Field>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" variant="hero" size="lg" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Publish listing
          </Button>
        </div>
      </form>
    </div>
  );
}
