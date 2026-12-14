import { Link } from "@tanstack/react-router";
import { BookOpen, Calendar, ShoppingBag, Users, Star, ArrowRight, Pencil } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import heroImg from "@/assets/hero-students.jpg";

const ADMIN_EMAIL = "aiu25102048@student.aiu.edu.my";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AIU Connect — Connecting Albukhary Students" },
      { name: "description", content: "Discover courses, events and the marketplace built by and for Albukhary International University students." },
      { property: "og:title", content: "AIU Connect" },
      { property: "og:description", content: "Connecting Albukhary Students." },
      { property: "og:url", content: "/" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: HomePage,
});

function HomePage() {
  return (
    <>
      <Hero />
      <Stats />
    </>
  );
}


function Hero() {
  return (
    <section className="bg-hero-gradient relative overflow-hidden">
      <div className="absolute inset-0 -z-0">
        <div className="animate-blob absolute -left-20 top-10 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="animate-blob absolute right-0 top-40 h-80 w-80 rounded-full bg-gold/20 blur-3xl" style={{ animationDelay: "4s" }} />
      </div>
      <div className="container relative mx-auto grid gap-12 px-4 py-20 md:grid-cols-2 md:py-28 lg:py-32">
        <div className="flex flex-col justify-center">
          <span className="glass mb-6 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            For Albukhary International University students
          </span>
          <h1 className="font-display text-5xl font-bold leading-[1.05] md:text-6xl lg:text-7xl">
            Connecting <span className="text-gradient-primary">Albukhary</span> Students
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground">
            The official digital hub for AIU. Discover student-led courses, campus events and a trusted
            marketplace — all in one place.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild variant="hero" size="xl">
              <Link to="/courses">Explore Courses <ArrowRight className="h-4 w-4" /></Link>
            </Button>
            <JoinCommunityButton />
          </div>
        </div>
        <div className="relative">
          <div className="animate-float overflow-hidden rounded-3xl shadow-[var(--shadow-glow)] ring-1 ring-border">
            <img src={heroImg} alt="AIU students collaborating" width={1600} height={1200} className="aspect-[4/3] w-full object-cover" />
          </div>
          <div className="glass absolute -bottom-6 -left-6 hidden rounded-2xl p-4 md:block">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-gold text-gold-foreground">
                <Star className="h-5 w-5 fill-current" />
              </div>
              <div>
                <p className="text-sm font-semibold">Rated by 1,200+ students</p>
                <p className="text-xs text-muted-foreground">Trusted across all faculties</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const { data } = useQuery({
    queryKey: ["home-stats"],
    queryFn: async () => {
      const [c, e, p, pr] = await Promise.all([
        supabase.from("courses").select("id", { count: "exact", head: true }),
        supabase.from("events").select("id", { count: "exact", head: true }),
        supabase.from("products").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
      ]);
      return {
        courses: c.count ?? 0,
        events: e.count ?? 0,
        products: p.count ?? 0,
        students: pr.count ?? 0,
      };
    },
  });

  const items = [
    { label: "Students", value: data?.students ?? 0, icon: Users },
    { label: "Courses", value: data?.courses ?? 0, icon: BookOpen },
    { label: "Events", value: data?.events ?? 0, icon: Calendar },
    { label: "Listings", value: data?.products ?? 0, icon: ShoppingBag },
  ];

  return (
    <section className="container mx-auto px-4 -mt-10 relative z-10">
      <div className="glass grid grid-cols-2 gap-4 rounded-3xl p-6 md:grid-cols-4 md:p-8">
        {items.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-3">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-2xl font-bold tabular-nums">{value.toLocaleString()}+</p>
              <p className="text-xs text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function JoinCommunityButton() {
  const { user } = useAuth();
  const isAdmin = user?.email === ADMIN_EMAIL;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const { data: url } = useQuery({
    queryKey: ["community_url"],
    queryFn: async () => {
      const { data } = await supabase.from("contact_info").select("value").eq("id", "community_url").maybeSingle();
      return (data?.value as string) || "https://t.me/";
    },
  });

  const save = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await supabase.from("contact_info").upsert({ id: "community_url", value, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Community link updated");
      qc.invalidateQueries({ queryKey: ["community_url"] });
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="glass" size="xl">
        <a href={url || "#"} target="_blank" rel="noopener noreferrer">Join Community</a>
      </Button>
      {isAdmin && (
        <>
          <Button
            variant="outline"
            size="icon"
            onClick={() => { setDraft(url || ""); setOpen(true); }}
            aria-label="Edit community link"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Community Link</DialogTitle>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="community-url">Telegram URL</Label>
                <Input
                  id="community-url"
                  type="url"
                  placeholder="https://t.me/yourgroup"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                <Button onClick={() => save.mutate(draft)} disabled={save.isPending}>
                  {save.isPending ? "Saving..." : "Save"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}


