import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Lock, PlayCircle, Clock, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { CourseEnrollModal } from "./CourseEnrollModal";

type Course = {
  id: string;
  title: string;
  price: number;
  user_id: string;
  instructor: string | null;
};

type Lesson = {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  position: number;
};

export function CourseAccessPanel({ course }: { course: Course }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [activeLesson, setActiveLesson] = useState<string | null>(null);

  const isOwner = user?.id === course.user_id;
  const isFree = Number(course.price) === 0;

  const { data: enrollment } = useQuery({
    queryKey: ["my-enrollment", course.id, user?.id],
    enabled: !!user && !isOwner,
    queryFn: async () => {
      const { data } = await supabase
        .from("course_enrollments")
        .select("*")
        .eq("course_id", course.id)
        .eq("student_id", user!.id)
        .maybeSingle();
      return data;
    },
  });

  const hasAccess = isOwner || isFree || enrollment?.status === "approved";

  const { data: lessons = [] } = useQuery({
    queryKey: ["course-lessons", course.id, hasAccess],
    enabled: !!user && hasAccess,
    queryFn: async () => {
      const { data } = await supabase
        .from("course_lessons")
        .select("*")
        .eq("course_id", course.id)
        .order("position", { ascending: true });
      return (data ?? []) as Lesson[];
    },
  });

  // Realtime for enrollment changes (student side)
  useEffect(() => {
    if (!user || isOwner) return;
    const ch = supabase
      .channel(`enr-${course.id}-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "course_enrollments", filter: `student_id=eq.${user.id}` },
        () => qc.invalidateQueries({ queryKey: ["my-enrollment", course.id, user.id] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, isOwner, course.id, qc]);

  if (!user) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center">
        <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
        <p className="mt-2 text-sm text-muted-foreground">Sign in to enroll and access course lessons.</p>
        <Button asChild variant="hero" className="mt-3">
          <Link to="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mt-8 border-t border-border pt-6">
      <h3 className="mb-4 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Course lessons
      </h3>

      {hasAccess ? (
        <>
          {lessons.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              {isOwner
                ? "You haven't added any lessons yet. Use the instructor panel below."
                : "The instructor hasn't uploaded lessons yet. Check back soon!"}
            </p>
          ) : (
            <div className="space-y-3">
              {lessons.map((l, i) => {
                const isActive = activeLesson === l.id;
                return (
                  <div key={l.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                    <button
                      onClick={() => setActiveLesson(isActive ? null : l.id)}
                      className="flex w-full items-center gap-3 p-4 text-left hover:bg-accent/50"
                    >
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                        <PlayCircle className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">Lesson {i + 1}</p>
                        <p className="truncate font-semibold">{l.title}</p>
                      </div>
                    </button>
                    {isActive && (
                      <div className="border-t border-border bg-black">
                        <video src={l.video_url} controls className="aspect-video w-full" autoPlay />
                        {l.description && (
                          <p className="whitespace-pre-wrap bg-card p-4 text-sm text-muted-foreground">{l.description}</p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-gold/5 p-6">
          <div className="flex items-start gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <Lock className="h-6 w-6" />
            </div>
            <div className="flex-1">
              {enrollment?.status === "proof_submitted" && (
                <>
                  <p className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Clock className="h-4 w-4" /> Waiting for instructor to confirm your payment
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    You'll get access to all lessons as soon as the instructor approves your payment proof.
                  </p>
                </>
              )}
              {enrollment?.status === "rejected" && (
                <>
                  <p className="flex items-center gap-1 font-semibold text-destructive">
                    <XCircle className="h-4 w-4" /> Your enrollment was rejected
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">Contact the instructor or try again.</p>
                  <Button onClick={() => setEnrollOpen(true)} variant="hero" className="mt-3">
                    Resubmit payment proof
                  </Button>
                </>
              )}
              {!enrollment && (
                <>
                  <p className="font-semibold">Full course locked</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pay RM {Number(course.price).toFixed(0)} and upload your proof. The instructor will confirm and unlock all lessons.
                  </p>
                  <Button onClick={() => setEnrollOpen(true)} variant="hero" className="mt-3">
                    Enroll for RM {Number(course.price).toFixed(0)}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {isFree && !isOwner && (
        <p className="mt-3 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-3.5 w-3.5" /> This course is free — full access granted.
        </p>
      )}

      <CourseEnrollModal open={enrollOpen} onOpenChange={setEnrollOpen} course={course} />
    </div>
  );
}
