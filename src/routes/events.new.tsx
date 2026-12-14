import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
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

export const Route = createFileRoute("/events/new")({
  head: () => ({ meta: [{ title: "Post an Event — AIU Connect" }] }),
  component: () => (
    <PostingGuard>
      <NewEventPage />
    </PostingGuard>
  ),
});

const CATEGORIES = ["Academic", "Sports", "Cultural", "Career", "Workshop", "Social"];

function NewEventPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    category: CATEGORIES[0],
    description: "",
    date: "",
    time: "",
    location: "",
    max_attendees: "",
    image: "",
    contact: "",
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleFile = async (file: File) => {
    if (!user) return;
    setUploading(true);
    try {
      const url = await uploadToBucket(file, user.id, "events");
      set("image", url);
      toast.success("Image uploaded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!form.title || !form.date) {
      toast.error("Title and date are required");
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from("events")
      .insert({
        user_id: user.id,
        title: form.title,
        category: form.category,
        description: form.description || null,
        date: form.date,
        time: form.time || null,
        location: form.location || null,
        max_attendees: form.max_attendees ? Number(form.max_attendees) : null,
        image: form.image || null,
        contact: form.contact || null,
      })
      .select("id")
      .single();
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Event published! 🎉");
    navigate({ to: "/events/$id", params: { id: data!.id } });
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 py-10 md:py-16">
      <button onClick={() => navigate({ to: "/events" })} className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to events
      </button>
      <h1 className="font-display text-3xl font-bold md:text-4xl">Post an event</h1>
      <p className="mt-1 text-muted-foreground">Bring your community together.</p>

      <form onSubmit={submit} className="glass mt-6 space-y-5 rounded-3xl p-6 md:p-8">
        <Field label="Event title"><Input required value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. AIU Hackathon 2026" /></Field>
        <Field label="Category"><Select value={form.category} onChange={(v) => set("category", v)} options={CATEGORIES} /></Field>
        <Field label="Description"><Textarea rows={4} value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="What's the event about?" /></Field>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Date"><Input required type="date" value={form.date} onChange={(e) => set("date", e.target.value)} /></Field>
          <Field label="Time"><Input type="time" value={form.time} onChange={(e) => set("time", e.target.value)} /></Field>
          <Field label="Location"><Input value={form.location} onChange={(e) => set("location", e.target.value)} placeholder="e.g. Auditorium A" /></Field>
          <Field label="Max attendees"><Input type="number" min={1} value={form.max_attendees} onChange={(e) => set("max_attendees", e.target.value)} placeholder="Optional" /></Field>
        </div>
        <Field label="Cover image">
          <FileDrop accept="image/*" preview={form.image} onFile={handleFile} loading={uploading} hint="Square or 16:9" />
        </Field>
        <Field label="Contact"><Input value={form.contact} onChange={(e) => set("contact", e.target.value)} placeholder="+60… or email" /></Field>

        <div className="flex justify-end pt-4">
          <Button type="submit" variant="hero" size="lg" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Publish event
          </Button>
        </div>
      </form>
    </div>
  );
}
