import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, Star, Clock, GraduationCap, Plus, Phone, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { InstructorCompact } from "@/components/InstructorProfile";

const CATEGORIES = ["All", "TOEFL & IELTS", "Programming", "Trading", "Languages", "Academic", "Design", "Business"] as const;

export const Route = createFileRoute("/courses/")({
  head: () => ({
    meta: [
      { title: "Courses — AIU Connect" },
      { name: "description", content: "Browse student-led courses across programming, languages, design and more at AIU." },
      { property: "og:title", content: "Courses — AIU Connect" },
      { property: "og:url", content: "/courses" },
    ],
    links: [{ rel: "canonical", href: "/courses" }],
  }),
  component: CoursesPage,
});

function CoursesPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["courses-list"],
    queryFn: async () => {
      const { data } = await supabase.from("courses").select("*").order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("courses-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "courses" }, () => {
        qc.invalidateQueries({ queryKey: ["courses-list"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const filtered = (data ?? []).filter((c) => {
    const matchesCat = cat === "All" || c.category === cat;
    const matchesQ = !q || c.title.toLowerCase().includes(q.toLowerCase()) || (c.description ?? "").toLowerCase().includes(q.toLowerCase());
    return matchesCat && matchesQ;
  });

  return (
    <div className="container mx-auto px-4 py-10 md:py-16">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Learn</p>
          <h1 className="font-display text-4xl font-bold md:text-5xl">Courses</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">Skills shared by AIU students, for AIU students.</p>
        </div>
        <Button asChild variant="hero" size="lg">
          <Link to="/courses/new"><Plus className="h-4 w-4" /> Post a course</Link>
        </Button>
      </div>

      <div className="mb-6 flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search courses…"
            className="h-12 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-sm"
          />
        </div>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-colors ${cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent"}`}
          >
            {c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass animate-pulse rounded-3xl">
              <div className="aspect-video bg-muted" />
              <div className="space-y-3 p-5">
                <div className="h-3 w-20 rounded bg-muted" />
                <div className="h-5 w-full rounded bg-muted" />
                <div className="h-3 w-3/4 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-16 text-center">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 font-display text-xl font-semibold">No courses found</h3>
          <p className="mt-1 text-sm text-muted-foreground">Try a different category or search term.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <Link key={c.id} to="/courses/$id" params={{ id: c.id }} className="group glass overflow-hidden rounded-3xl transition-all hover:-translate-y-1 hover:shadow-[var(--shadow-glow)]">
              <div className="relative aspect-video w-full overflow-hidden bg-muted">
                {c.video ? (
                  <video src={c.video} className="h-full w-full object-cover" muted loop playsInline />
                ) : c.image ? (
                  <img src={c.image} alt={c.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                ) : (
                  <div className="grid h-full place-items-center bg-gradient-primary text-primary-foreground">
                    <BookOpen className="h-10 w-10 opacity-80" />
                  </div>
                )}
                <div className="absolute left-3 top-3 flex gap-1.5">
                  {c.format && <span className="rounded-full bg-background/80 px-2 py-0.5 text-[10px] font-medium backdrop-blur">{c.format}</span>}
                  {c.level && <span className="rounded-full bg-gold/90 px-2 py-0.5 text-[10px] font-medium text-gold-foreground backdrop-blur">{c.level}</span>}
                </div>
              </div>
              <div className="p-5">
                <p className="text-xs font-medium text-primary">{c.category}</p>
                <h3 className="mt-1 line-clamp-2 font-display text-lg font-semibold">{c.title}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.description}</p>

                <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <div className="min-w-0 flex-1">
                    <InstructorCompact userId={c.user_id} fallbackName={c.instructor} />
                  </div>
                  <span className="ml-auto flex shrink-0 items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-gold text-gold" /> {Number(c.rating ?? 5).toFixed(1)}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <div className="space-y-0.5 text-xs text-muted-foreground">
                    {c.duration && <p className="flex items-center gap-1"><Clock className="h-3 w-3" />{c.duration}</p>}
                    {c.certificate && <p className="flex items-center gap-1 text-gold"><GraduationCap className="h-3 w-3" />Certificate</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-bold text-primary">RM {Number(c.price).toFixed(0)}</p>
                    {c.contact && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Phone className="h-3 w-3" /> {c.contact}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
