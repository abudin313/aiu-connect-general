import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Mail, MapPin, Phone, ChevronDown, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";

const ADMIN_EMAIL = "aiu25102048@student.aiu.edu.my";

const FAQ = [
  { q: "Who can use AIU Connect?", a: "Any current Albukhary International University student can sign up using their student email." },
  { q: "Is posting courses or products free?", a: "Yes — AIU Connect is built for students, by students. There are no posting fees." },
  { q: "How do I delete a listing?", a: "Open your profile, find the listing under My Courses / Events / Listings, and tap the delete icon. Only the original poster can delete it." },
  { q: "Is my data safe?", a: "We use industry-standard encryption and Row Level Security. Your contact info is only shared on listings you choose to publish." },
];

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — AIU Connect" },
      { name: "description", content: "Get in touch with the AIU Connect team." },
      { property: "og:url", content: "/contact" },
    ],
    links: [{ rel: "canonical", href: "/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [open, setOpen] = useState<number | null>(0);
  const { user } = useAuth();
  const isAdmin = user?.email === ADMIN_EMAIL;
  const qc = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const { data: info } = useQuery({
    queryKey: ["contact-info"],
    queryFn: async () => {
      const { data } = await supabase.from("contact_info").select("id,value");
      const map: Record<string, string> = {};
      (data ?? []).forEach((r: { id: string; value: string }) => { map[r.id] = r.value; });
      return map;
    },
  });

  const save = useMutation({
    mutationFn: async (values: Record<string, string>) => {
      const rows = ["email", "phone", "address"].map((id) => ({
        id,
        value: values[id] ?? "",
        updated_at: new Date().toISOString(),
      }));
      const { error } = await supabase.from("contact_info").upsert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Contact details updated");
      qc.invalidateQueries({ queryKey: ["contact-info"] });
      setEditOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEditor = () => {
    setDraft({
      email: info?.email ?? "",
      phone: info?.phone ?? "",
      address: info?.address ?? "",
    });
    setEditOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    toast.success("Message sent! We'll be in touch soon.");
    (e.target as HTMLFormElement).reset();
  };

  const email = info?.email ?? "";
  const phone = info?.phone ?? "";
  const address = info?.address ?? "";

  return (
    <div className="container mx-auto px-4 py-10 md:py-16">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">Get in touch</p>
        <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">We'd love to hear from you</h1>
        <p className="mt-3 text-muted-foreground">Questions, feedback, partnerships — drop us a line.</p>
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-2">
        <form onSubmit={handleSubmit} className="glass space-y-4 rounded-3xl p-6 md:p-8">
          <div className="grid gap-4 md:grid-cols-2">
            <input required placeholder="Name" className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm" />
            <input required type="email" placeholder="Email" className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm" />
          </div>
          <input required placeholder="Subject" className="h-12 w-full rounded-xl border border-input bg-background px-4 text-sm" />
          <textarea required rows={6} placeholder="Tell us how we can help…" className="w-full rounded-xl border border-input bg-background p-4 text-sm" />
          <Button type="submit" variant="hero" size="lg" className="w-full">Send message</Button>
        </form>

        <div className="space-y-6">
          <div className="glass space-y-3 rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Reach us directly</h3>
              {isAdmin && (
                <button
                  onClick={openEditor}
                  className="grid h-8 w-8 place-items-center rounded-lg border border-dashed border-primary/60 text-primary transition-colors hover:bg-primary/10"
                  aria-label="Edit contact details"
                  title="Edit contact details"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
            </div>
            {email && (
              <a href={`mailto:${email}`} className="flex items-center gap-3 text-sm hover:text-primary">
                <Mail className="h-4 w-4 text-primary" /> {email}
              </a>
            )}
            {phone && (
              <a href={`tel:${phone.replace(/\s+/g, "")}`} className="flex items-center gap-3 text-sm hover:text-primary">
                <Phone className="h-4 w-4 text-primary" /> {phone}
              </a>
            )}
            {address && (
              <p className="flex items-start gap-3 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 text-primary" />{address}
              </p>
            )}
          </div>
          <div className="glass overflow-hidden rounded-3xl">
            <iframe
              title="AIU map"
              src="https://www.openstreetmap.org/export/embed.html?bbox=100.36%2C6.10%2C100.40%2C6.14&layer=mapnik&marker=6.12%2C100.38"
              className="h-64 w-full"
              loading="lazy"
            />
          </div>
        </div>
      </div>

      <div className="mx-auto mt-16 max-w-3xl">
        <h2 className="mb-6 text-center font-display text-3xl font-bold">Frequently asked</h2>
        <div className="space-y-3">
          {FAQ.map((item, i) => (
            <div key={i} className="glass overflow-hidden rounded-2xl">
              <button onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center justify-between gap-4 p-5 text-left">
                <span className="font-medium">{item.q}</span>
                <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && <p className="border-t border-border px-5 py-4 text-sm text-muted-foreground">{item.a}</p>}
            </div>
          ))}
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit contact details</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="ci-email">Email</Label>
              <Input id="ci-email" placeholder="hello@aiu.edu.my" value={draft.email ?? ""} onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ci-phone">Phone</Label>
              <Input id="ci-phone" placeholder="+60 4 914 3000" value={draft.phone ?? ""} onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ci-address">Address</Label>
              <Textarea id="ci-address" rows={3} placeholder="Street, City, Country" value={draft.address ?? ""} onChange={(e) => setDraft((d) => ({ ...d, address: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(draft)} disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
