import { useQuery } from "@tanstack/react-query";
import { BadgeCheck, BookOpen, Calendar } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type Profile = {
  full_name: string | null;
  avatar_url: string | null;
  course_of_study: string | null;
  year: string | null;
  bio: string | null;
};

function useInstructor(userId?: string | null) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, avatar_url, course_of_study, year, bio")
        .eq("user_id", userId!)
        .maybeSingle();
      return (data as Profile | null) ?? null;
    },
  });
}

function initials(name?: string | null, fallback = "A") {
  if (!name) return fallback;
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
}

/** Compact instructor strip for course cards. */
export function InstructorCompact({
  userId,
  fallbackName,
}: {
  userId?: string | null;
  fallbackName?: string | null;
}) {
  const { data: p } = useInstructor(userId);
  const name = p?.full_name ?? fallbackName ?? "AIU Student";
  const meta = [p?.course_of_study, p?.year].filter(Boolean).join(" · ");

  return (
    <div className="flex min-w-0 items-center gap-2">
      <Avatar className="h-7 w-7">
        {p?.avatar_url && <AvatarImage src={p.avatar_url} alt={name} />}
        <AvatarFallback className="bg-gradient-primary text-[11px] font-semibold text-primary-foreground">
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-foreground">{name}</p>
        {meta && <p className="truncate text-[10px] text-muted-foreground">{meta}</p>}
      </div>
      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary">
        <BadgeCheck className="h-2.5 w-2.5" /> AIU
      </span>
    </div>
  );
}

/** Full instructor profile card for course detail pages. */
export function InstructorProfile({
  userId,
  fallbackName,
}: {
  userId?: string | null;
  fallbackName?: string | null;
}) {
  const { data: p, isLoading } = useInstructor(userId);
  const name = p?.full_name ?? fallbackName ?? "AIU Student";

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-start gap-4">
        <Avatar className="h-16 w-16 ring-2 ring-primary/30">
          {p?.avatar_url && <AvatarImage src={p.avatar_url} alt={name} />}
          <AvatarFallback className="bg-gradient-primary text-lg font-bold text-primary-foreground">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-lg font-bold">{name}</h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
              <BadgeCheck className="h-3 w-3" /> AIU Student
            </span>
          </div>
          {isLoading ? (
            <p className="mt-1 text-xs text-muted-foreground">Loading profile…</p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {p?.course_of_study && (
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3 w-3" /> {p.course_of_study}
                </span>
              )}
              {p?.year && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> {p.year}
                </span>
              )}
            </div>
          )}
          {p?.bio && (
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-foreground/80">{p.bio}</p>
          )}
        </div>
      </div>
    </div>
  );
}
