import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { uploadToBucket } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PostingGuard } from "@/components/PostingGuard";

export const Route = createFileRoute("/courses/new")({
  head: () => ({ meta: [{ title: "Post a Course — AIU Connect" }] }),
  component: () => (
    <PostingGuard>
      <NewCoursePage />
    </PostingGuard>
  ),
});

const CATEGORIES = ["TOEFL & IELTS", "Programming", "Trading", "Languages", "Academic", "Design", "Business"];
const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const FORMATS = ["Online", "In-person", "Hybrid"];

const STEPS = ["Basics", "Pricing & details", "Media", "Contact & publish"];

function NewCoursePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"image" | "video" | null>(null);

  const [form, setForm] = useState({
    title: "",
    category: CATEGORIES[0],
    description: "",
    level: "Beginner",
    format: "Online",
    duration: "",
    price: 0,
    max_students: "",
    certificate: false,
    prerequisites: "",
    image: "",
    video: "",
    instructor: "",
    contact: "",
  });

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleFile = async (file: File, kind: "image" | "video") => {
    if (!user) return;
    setUploading(kind);
    try {
      const url = await uploadToBucket(file, user.id, `courses/${kind}`);
      set(kind, url);
      toast.success(`${kind === "image" ? "Image" : "Video"} uploaded`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(null);
    }
  };

  const canNext = () => {
    if (step === 0) return form.title.trim() && form.description.trim();
    return true;
  };

  const submit = async () => {
    if (!user) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("courses")
      .insert({
        user_id: user.id,
        title: form.title,
        category: form.category,
        description: form.description,
        level: form.level,
        format: form.format,
        duration: form.duration || null,
        price: Number(form.price) || 0,
        max_students: form.max_students ? Number(form.max_students) : null,
        certificate: form.certificate,
        prerequisites: form.prerequisites || null,
        image: form.image || null,
        video: form.video || null,
        instructor: form.instructor || null,
        contact: form.contact || null,
      })
      .select("id")
      .single();
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Course published! 🎉");
    navigate({ to: "/courses/$id", params: { id: data!.id } });
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 md:py-16">
      <button onClick={() => navigate({ to: "/courses" })} className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to courses
      </button>

      <h1 className="font-display text-3xl font-bold md:text-4xl">Post a course</h1>
      <p className="mt-1 text-muted-foreground">Share what you know with the AIU community.</p>

      <Stepper step={step} />

      <div className="glass mt-6 rounded-3xl p-6 md:p-8">
        {step === 0 && (
          <div className="space-y-5">
            <Field label="Course title">
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. IELTS Speaking Mastery" />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(v) => set("category", v)} options={CATEGORIES} />
            </Field>
            <Field label="Description">
              <Textarea rows={5} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What will students learn? Who is this for?" />
            </Field>
          </div>
        )}
        {step === 1 && (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Level"><Select value={form.level} onChange={(v) => set("level", v)} options={LEVELS} /></Field>
              <Field label="Format"><Select value={form.format} onChange={(v) => set("format", v)} options={FORMATS} /></Field>
              <Field label="Duration"><Input value={form.duration} onChange={(e) => set("duration", e.target.value)} placeholder="e.g. 6 weeks" /></Field>
              <Field label="Max students"><Input type="number" min={1} value={form.max_students} onChange={(e) => set("max_students", e.target.value)} placeholder="Optional" /></Field>
              <Field label="Price (RM)"><Input type="number" min={0} value={form.price} onChange={(e) => set("price", Number(e.target.value))} /></Field>
              <Field label="Prerequisites"><Input value={form.prerequisites} onChange={(e) => set("prerequisites", e.target.value)} placeholder="None / basic English…" /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.certificate} onChange={(e) => set("certificate", e.target.checked)} className="accent-primary" />
              Issue completion certificate
            </label>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-5">
            <Field label="Cover image">
              <FileDrop accept="image/*" preview={form.image} onFile={(f) => handleFile(f, "image")} loading={uploading === "image"} hint="PNG, JPG up to ~10MB" />
            </Field>
            <Field label="Preview video (optional)">
              <FileDrop accept="video/*" preview={form.video} onFile={(f) => handleFile(f, "video")} loading={uploading === "video"} kind="video" hint="Short intro / trailer" />
            </Field>
          </div>
        )}
        {step === 3 && (
          <div className="space-y-5">
            <Field label="Instructor name"><Input value={form.instructor} onChange={(e) => set("instructor", e.target.value)} placeholder="Your name" /></Field>
            <Field label="WhatsApp number">
              <Input value={form.contact} onChange={(e) => set("contact", e.target.value)} placeholder="+60 12-345 6789" inputMode="tel" />
            </Field>
            <p className="-mt-3 text-xs text-muted-foreground">Students will tap this to message you on WhatsApp.</p>
            <div className="rounded-2xl border border-border bg-card/40 p-4 text-sm text-muted-foreground">
              Ready to publish <strong className="text-foreground">{form.title || "your course"}</strong>? You can edit it anytime from your profile.
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button variant="hero" onClick={() => setStep((s) => s + 1)} disabled={!canNext()}>
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button variant="hero" onClick={submit} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Publish course
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="mt-6 grid grid-cols-4 gap-2">
      {STEPS.map((label, i) => (
        <li key={label} className={`rounded-xl border px-3 py-2 text-center text-xs font-medium ${i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "border-primary/40 bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground"}`}>
          <span className="hidden md:inline">{i + 1}. </span>{label}
        </li>
      ))}
    </ol>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm">
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

export function FileDrop({ accept, preview, onFile, loading, kind = "image", hint }: { accept: string; preview?: string; onFile: (f: File) => void; loading?: boolean; kind?: "image" | "video"; hint?: string }) {
  return (
    <label className="group relative flex min-h-[160px] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-input bg-card/40 p-4 text-center text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground">
      {preview ? (
        kind === "video" ? (
          <video src={preview} className="absolute inset-0 h-full w-full object-cover" muted />
        ) : (
          <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )
      ) : (
        <>
          {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Upload className="h-6 w-6" />}
          <span className="mt-2 font-medium">{loading ? "Uploading…" : "Click to upload"}</span>
          {hint && <span className="text-xs">{hint}</span>}
        </>
      )}
      <input
        type="file"
        accept={accept}
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      {preview && (
        <span className="absolute bottom-2 right-2 rounded-full bg-background/90 px-2 py-1 text-[10px] font-medium shadow">
          Replace
        </span>
      )}
    </label>
  );
}
