import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Check, Clock, MapPin, Phone, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/events/$id")({
  head: () => ({ meta: [{ title: "Event — AIU Connect" }] }),
  component: EventDetailPage,
});

function EventDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: event, isLoading } = useQuery({
    queryKey: ["event", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: attendees } = useQuery({
    queryKey: ["event-rsvps", id],
    queryFn: async () => {
      const { count } = await supabase.from("rsvps").select("id", { count: "exact", head: true }).eq("event_id", id);
      return count ?? 0;
    },
  });

  const { data: going } = useQuery({
    queryKey: ["event-going", id, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("rsvps").select("id").eq("event_id", id).eq("user_id", user!.id).maybeSingle();
      return !!data;
    },
  });

  const rsvp = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Please sign in to RSVP");
      const { error } = await supabase.from("rsvps").insert({ event_id: id, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("You're going! 🎉");
      qc.invalidateQueries({ queryKey: ["event-rsvps", id] });
      qc.invalidateQueries({ queryKey: ["event-going", id] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Event deleted");
      qc.invalidateQueries({ queryKey: ["events-list"] });
      navigate({ to: "/events" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  if (!event) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">Event not found.</p>
        <Button asChild className="mt-4"><Link to="/events"></Link></Button>
      </div>
    );
  }

  const isOwner = user?.id === event.user_id;
  const eventDate = new Date(`${event.date}T${event.time ?? "00:00"}`);

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 md:py-16">
      <Link to="/events" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All events
      </Link>

      <div className="grid gap-6 md:grid-cols-[1.5fr_1fr]">
        <div className="glass overflow-hidden rounded-3xl">
          <div className="relative aspect-video bg-muted">
            {event.image ? (
              <img src={event.image} alt={event.title} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center bg-gradient-gold text-gold-foreground">
                <Calendar className="h-16 w-16 opacity-80" />
              </div>
            )}
          </div>
          <div className="p-6 md:p-8">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">{event.category}</p>
            <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">{event.title}</h1>
            {event.description && <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{event.description}</p>}
            {isOwner && (
              <div className="mt-6 flex justify-end">
                <Button variant="ghost" onClick={() => del.mutate()} disabled={del.isPending} className="text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" /> Delete event
                </Button>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <Countdown target={eventDate} />
          <div className="glass space-y-3 rounded-3xl p-6">
            <Row icon={Calendar} text={eventDate.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" })} />
            {event.time && <Row icon={Clock} text={event.time.slice(0, 5)} />}
            {event.location && <Row icon={MapPin} text={event.location} />}
            <Row icon={Users} text={`${attendees ?? 0}${event.max_attendees ? ` / ${event.max_attendees}` : ""} going`} />
            {event.contact && <Row icon={Phone} text={event.contact} />}

            <Button
              onClick={() => rsvp.mutate()}
              disabled={going || rsvp.isPending}
              variant={going ? "outline" : "hero"}
              size="lg"
              className="mt-2 w-full"
            >
              {going ? <><Check className="h-4 w-4" /> You're going</> : "RSVP now"}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Row({ icon: Icon, text }: { icon: React.ComponentType<{ className?: string }>; text: string }) {
  return (
    <div className="flex items-start gap-3 text-sm">
      <Icon className="mt-0.5 h-4 w-4 text-primary" />
      <span>{text}</span>
    </div>
  );
}

function Countdown({ target }: { target: Date }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  const past = target.getTime() < now;

  if (past) {
    return (
      <div className="glass rounded-3xl p-6 text-center">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Event status</p>
        <p className="mt-1 font-display text-2xl font-bold">Happened</p>
      </div>
    );
  }

  return (
    <div className="glass rounded-3xl p-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">Starts in</p>
      <div className="mt-3 grid grid-cols-4 gap-2 tabular-nums">
        {[
          { v: d, l: "days" },
          { v: h, l: "hrs" },
          { v: m, l: "min" },
          { v: s, l: "sec" },
        ].map(({ v, l }) => (
          <div key={l} className="rounded-2xl bg-gradient-primary p-3 text-primary-foreground">
            <p className="font-display text-2xl font-bold">{String(v).padStart(2, "0")}</p>
            <p className="text-[10px] opacity-90">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
