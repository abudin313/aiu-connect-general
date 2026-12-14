import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Calendar, MapPin, Clock, Plus, Users, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

const CATEGORIES = ["All", "Academic", "Sports", "Cultural", "Career", "Workshop", "Social"] as const;

export const Route = createFileRoute("/events/")({
  head: () => ({
    meta: [
      { title: "Events — AIU Connect" },
      { name: "description", content: "Upcoming campus events, workshops, sports and cultural gatherings at AIU." },
      { property: "og:title", content: "Events — AIU Connect" },
      { property: "og:url", content: "/events" },
    ],
    links: [{ rel: "canonical", href: "/events" }],
  }),
  component: EventsPage,
});

function EventsPage() {
  const [cat, setCat] = useState<string>("All");
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: events, isLoading } = useQuery({
    queryKey: ["events-list"],
    queryFn: async () => {
      const { data } = await supabase.from("events").select("*").order("date");
      return data ?? [];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("events-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, () => {
        qc.invalidateQueries({ queryKey: ["events-list"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const { data: myRsvps } = useQuery({
    queryKey: ["my-rsvps", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("rsvps").select("event_id").eq("user_id", user!.id);
      return new Set((data ?? []).map((r) => r.event_id as string));
    },
  });

  const rsvp = useMutation({
    mutationFn: async (eventId: string) => {
      if (!user) throw new Error("Please sign in to RSVP");
      const { error } = await supabase.from("rsvps").insert({ event_id: eventId, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("You're going! 🎉");
      qc.invalidateQueries({ queryKey: ["my-rsvps"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = (events ?? []).filter((e) => cat === "All" || e.category === cat);

  return (
    <div className="container mx-auto px-4 py-10 md:py-16">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{"\n"}</p>
          <h1 className="font-display text-4xl font-bold md:text-5xl">Events</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">RSVP to what's coming up at AIU.</p>
        </div>
        <Button asChild variant="hero" size="lg">
          <Link to="/events/new"><Plus className="h-4 w-4" /> Post an event</Link>
        </Button>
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
        <SkeletonGrid />
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-16 text-center">
          <Calendar className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 font-display text-xl font-semibold">No events yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Be the first to post an event for your community.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((e) => {
            const going = myRsvps?.has(e.id);
            const days = Math.ceil((new Date(e.date).getTime() - Date.now()) / 86400000);
            return (
              <article key={e.id} className="glass overflow-hidden rounded-3xl transition-all hover:-translate-y-1">
                <Link to="/events/$id" params={{ id: e.id }} className="block">
                  <div className="relative aspect-video bg-muted">
                    {e.image ? (
                      <img src={e.image} alt={e.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center bg-gradient-gold text-gold-foreground">
                        <Calendar className="h-12 w-12 opacity-80" />
                      </div>
                    )}
                    {days >= 0 && days <= 30 && (
                      <div className="absolute right-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold backdrop-blur">
                        {days === 0 ? "Today" : days === 1 ? "Tomorrow" : `in ${days}d`}
                      </div>
                    )}
                  </div>
                </Link>
                <div className="p-5">
                  <Link to="/events/$id" params={{ id: e.id }}>
                    <p className="text-xs font-medium text-gold">{e.category}</p>
                    <h3 className="mt-1 line-clamp-2 font-display text-lg font-semibold hover:text-primary">{e.title}</h3>
                  </Link>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{e.description}</p>

                  <ul className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                    <li className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5" />{new Date(e.date).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</li>
                    {e.time && <li className="flex items-center gap-2"><Clock className="h-3.5 w-3.5" />{e.time.slice(0, 5)}</li>}
                    {e.location && <li className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" />{e.location}</li>}
                    {e.max_attendees && <li className="flex items-center gap-2"><Users className="h-3.5 w-3.5" />Up to {e.max_attendees} attendees</li>}
                  </ul>

                  <Button
                    onClick={() => rsvp.mutate(e.id)}
                    disabled={going || rsvp.isPending}
                    variant={going ? "outline" : "hero"}
                    className="mt-5 w-full"
                  >
                    {going ? <><Check className="h-4 w-4" /> You're going</> : "RSVP"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="glass animate-pulse rounded-3xl">
          <div className="aspect-video bg-muted" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-20 rounded bg-muted" />
            <div className="h-5 w-full rounded bg-muted" />
            <div className="h-3 w-3/4 rounded bg-muted" />
            <div className="h-10 w-full rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
