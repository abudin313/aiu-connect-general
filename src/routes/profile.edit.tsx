import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { uploadToBucket } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FileDrop, Select } from "./courses.new";
import { PostingGuard } from "@/components/PostingGuard";

export const Route = createFileRoute("/profile/edit")({
  head: () => ({ meta: [{ title: "Edit Profile — AIU Connect" }] }),
  component: () => (
    <PostingGuard>
      <EditProfilePage />
    </PostingGuard>
  ),
});

const YEARS = ["1", "2", "3", "4", "5"];
const PAYMENT_METHODS = ["Bank transfer", "Touch 'n Go eWallet", "DuitNow", "Cash on meet-up", "Other"];

function EditProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    student_id: "",
    course_of_study: "",
    year: "1",
    bio: "",
    avatar_url: "",
    payment_method: "",
    payment_account: "",
    payment_qr_url: "",
  });

  const { data: profile } = useQuery({
    queryKey: ["profile-edit", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.rpc("get_my_profile");
      return (Array.isArray(data) ? data[0] : data) ?? null;
    },
  });

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        student_id: profile.student_id ?? "",
        course_of_study: profile.course_of_study ?? "",
        year: profile.year ?? "1",
        bio: profile.bio ?? "",
        avatar_url: profile.avatar_url ?? "",
        payment_method: (profile as { payment_method?: string | null }).payment_method ?? "",
        payment_account: (profile as { payment_account?: string | null }).payment_account ?? "",
        payment_qr_url: (profile as { payment_qr_url?: string | null }).payment_qr_url ?? "",
      });
    }
  }, [profile]);

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleAvatar = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const url = await uploadToBucket(file, user.id, "avatars");
      set("avatar_url", url);
      toast.success("Avatar uploaded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleQr = async (file: File) => {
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const payload = {
      user_id: user.id,
      full_name: form.full_name,
      student_id: form.student_id || null,
      course_of_study: form.course_of_study || null,
      year: form.year || null,
      bio: form.bio || null,
      avatar_url: form.avatar_url || null,
      payment_method: form.payment_method || null,
      payment_account: form.payment_account || null,
      payment_qr_url: form.payment_qr_url || null,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase
      .from("profiles")
      .upsert(payload, { onConflict: "user_id" });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    navigate({ to: "/profile" });
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 md:py-16">
      <button onClick={() => navigate({ to: "/profile" })} className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to profile
      </button>
      <h1 className="font-display text-3xl font-bold md:text-4xl">Edit profile</h1>

      <form onSubmit={submit} className="glass mt-6 space-y-5 rounded-3xl p-6 md:p-8">
        <Field label="Avatar">
          <div className="w-40">
            <FileDrop accept="image/*" preview={form.avatar_url} onFile={handleAvatar} loading={uploading} hint="Square image works best" />
          </div>
        </Field>
        <Field label="Full name"><Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} required /></Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Student ID"><Input value={form.student_id} onChange={(e) => set("student_id", e.target.value)} placeholder="e.g. AIU240123" /></Field>
          <Field label="Year"><Select value={form.year} onChange={(v) => set("year", v)} options={YEARS} /></Field>
        </div>
        <Field label="Course of study"><Input value={form.course_of_study} onChange={(e) => set("course_of_study", e.target.value)} placeholder="e.g. Computer Science" /></Field>
        <Field label="Bio"><Textarea rows={4} value={form.bio} onChange={(e) => set("bio", e.target.value)} placeholder="A short intro about yourself" /></Field>

        <div className="border-t border-border pt-5">
          <h2 className="font-display text-lg font-semibold">Payment details</h2>
          <p className="text-xs text-muted-foreground">Shown to buyers when they click "Buy now" on your listings.</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Field label="Payment method"><Select value={form.payment_method || PAYMENT_METHODS[0]} onChange={(v) => set("payment_method", v)} options={PAYMENT_METHODS} /></Field>
            <Field label="Account / number"><Input value={form.payment_account} onChange={(e) => set("payment_account", e.target.value)} placeholder="e.g. Maybank 1234567890 — John" /></Field>
          </div>
          <div className="mt-4">
            <Field label="QR code image (optional)">
              <div className="w-48">
                <FileDrop accept="image/*" preview={form.payment_qr_url} onFile={handleQr} loading={qrUploading} hint="DuitNow / TNG QR" />
              </div>
            </Field>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="submit" variant="hero" size="lg" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}
