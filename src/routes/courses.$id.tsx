import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, Clock, GraduationCap, MessageCircle, Star, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { CourseInteractions } from "@/components/CourseInteractions";
import { InstructorProfile } from "@/components/InstructorProfile";
import { CourseAccessPanel } from "@/components/CourseAccessPanel";
import { CourseInstructorPanel } from "@/components/CourseInstructorPanel";

export const Route = createFileRoute("/courses/$id")({
  head: () => ({ meta: [{ title: "Course — AIU Connect" }] }),
  component: CourseDetailPage,
});

function CourseDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("courses").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("courses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Course deleted");
      qc.invalidateQueries({ queryKey: ["courses-list"] });
      navigate({ to: "/courses" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  }
  if (!course) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">Course not found.</p>
        <Button asChild className="mt-4"><Link to="/courses">Browse courses</Link></Button>
      </div>
    );
  }

  const isOwner = user?.id === course.user_id;

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 md:py-16">
      <Link to="/courses" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All courses
      </Link>

      <div className="glass overflow-hidden rounded-3xl">
        <div className="relative aspect-video bg-muted">
          {course.video ? (
            <video src={course.video} controls className="h-full w-full object-cover" />
          ) : course.image ? (
            <img src={course.image} alt={course.title} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center bg-gradient-primary text-primary-foreground">
              <BookOpen className="h-16 w-16 opacity-80" />
            </div>
          )}
        </div>
        <div className="p-6 md:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{course.category}</p>
          <h1 className="mt-1 font-display text-3xl font-bold md:text-4xl">{course.title}</h1>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {course.level && <Chip>{course.level}</Chip>}
            {course.format && <Chip>{course.format}</Chip>}
            {course.duration && <Chip><Clock className="h-3 w-3" />{course.duration}</Chip>}
            {course.max_students && <Chip><Users className="h-3 w-3" />Max {course.max_students}</Chip>}
            {course.certificate && <Chip className="bg-gold/20 text-gold-foreground"><GraduationCap className="h-3 w-3" />Certificate</Chip>}
          </div>

          <p className="mt-6 whitespace-pre-wrap text-sm leading-relaxed">{course.description}</p>

          {course.prerequisites && (
            <div className="mt-6">
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">Prerequisites</h3>
              <p className="mt-1 text-sm">{course.prerequisites}</p>
            </div>
          )}

          <div className="mt-8 border-t border-border pt-6">
            <h3 className="mb-3 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              Instructor
            </h3>
            <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
              <InstructorProfile userId={course.user_id} fallbackName={course.instructor} />
              <div className="flex flex-col items-end justify-center text-right md:pl-4">
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="h-3 w-3 fill-gold text-gold" /> {Number(course.rating ?? 5).toFixed(1)} rating
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-primary">RM {Number(course.price).toFixed(0)}</p>
                {course.contact && (
                  <a
                    href={`https://wa.me/${course.contact.replace(/[^\d]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp {course.contact}
                  </a>
                )}
              </div>
            </div>
          </div>

          {isOwner && (
            <div className="mt-6 flex justify-end">
              <Button variant="ghost" onClick={() => del.mutate()} disabled={del.isPending} className="text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4" /> Delete course
              </Button>
            </div>
          )}

          <CourseAccessPanel
            course={{
              id: course.id,
              title: course.title,
              price: Number(course.price),
              user_id: course.user_id,
              instructor: course.instructor,
            }}
          />

          {isOwner && (
            <CourseInstructorPanel courseId={course.id} courseTitle={course.title} />
          )}

          <CourseInteractions courseId={course.id} />

        </div>
      </div>
    </div>
  );
}

function Chip({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 font-medium ${className}`}>{children}</span>;
}
