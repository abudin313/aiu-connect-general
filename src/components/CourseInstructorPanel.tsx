import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, Plus, Trash2, X, Upload, Users, Video } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { uploadToBucket } from "@/lib/upload";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Enrollment = {
  id: string;
  student_id: string;
  status: string;
  payment_proof_url: string | null;
  message: string | null;
  created_at: string;
};

type Lesson = {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  position: number;
};

export function CourseInstructorPanel({
  courseId,
  courseTitle,
}: {
  courseId: string;
  courseTitle: string;
}) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: enrollments = [] } = useQuery({
    queryKey: ["enrollments", courseId],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("course_enrollments")
        .select("*")
        .eq("course_id", courseId)
        .order("created_at", { ascending: false });
      return (data ?? []) as Enrollment[];
    },
  });

  const studentIds = Array.from(new Set(enrollments.map((e) => e.student_id)));
  const { data: profiles = [] } = useQuery({
    queryKey: ["enrollment-profiles", courseId, studentIds.join(",")],
    enabled: studentIds.length > 0,
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("user_id, full_name, avatar_url")
        .in("user_id", studentIds);
      return data ?? [];
    },
  });
  const profileMap = new Map(profiles.map((p) => [p.user_id, p]));

  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`inst-enr-${courseId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "course_enrollments", filter: `course_id=eq.${courseId}` },
        () => qc.invalidateQueries({ queryKey: ["enrollments", courseId] }),
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, courseId, qc]);

  const updateStatus = useMutation({
    mutationFn: async ({ id, studentId, next }: { id: string; studentId: string; next: "approved" | "rejected" }) => {
      const { error } = await supabase
        .from("course_enrollments")
        .update({ status: next })
        .eq("id", id);
      if (error) throw error;
      await supabase.from("notifications").insert({
        user_id: studentId,
        type: next === "approved" ? "enrollment_approved" : "enrollment_rejected",
        message:
          next === "approved"
            ? `✅ Your access to "${courseTitle}" has been approved. Start learning!`
            : `Your enrollment for "${courseTitle}" was rejected. Contact the instructor.`,
      });
    },
    onSuccess: (_d, v) => {
      toast.success(v.next === "approved" ? "Access granted" : "Enrollment rejected");
      qc.invalidateQueries({ queryKey: ["enrollments", courseId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mt-10 space-y-8 border-t border-border pt-8">
      <div>
        <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
          <Video className="h-5 w-5 text-primary" /> Manage lessons
        </h3>
        <LessonsManager courseId={courseId} />
      </div>

      <div>
        <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
          <Users className="h-5 w-5 text-primary" /> Enrollment requests
          {enrollments.length > 0 && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
              {enrollments.length}
            </span>
          )}
        </h3>
        {enrollments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
            No enrollment requests yet.
          </p>
        ) : (
          <div className="space-y-3">
            {enrollments.map((e) => {
              const p = profileMap.get(e.student_id);
              return (
                <div key={e.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="flex flex-1 gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                        {p?.avatar_url ? (
                          <img src={p.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="grid h-full place-items-center text-xs font-semibold text-muted-foreground">
                            {(p?.full_name ?? "?").charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{p?.full_name ?? "Student"}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(e.created_at).toLocaleString()} ·{" "}
                          <span className={`font-medium capitalize ${
                            e.status === "approved" ? "text-emerald-600" :
                            e.status === "rejected" ? "text-destructive" : "text-amber-600"
                          }`}>
                            {e.status.replace("_", " ")}
                          </span>
                        </p>
                        {e.message && (
                          <p className="mt-2 whitespace-pre-wrap rounded-lg bg-muted/50 p-2 text-sm">
                            "{e.message}"
                          </p>
                        )}
                        {e.payment_proof_url && (
                          <a
                            href={e.payment_proof_url}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 block"
                          >
                            <img
                              src={e.payment_proof_url}
                              alt="Payment proof"
                              className="max-h-48 rounded-lg border object-contain"
                            />
                          </a>
                        )}
                      </div>
                    </div>
                    {e.status !== "approved" && (
                      <div className="flex shrink-0 gap-2">
                        <Button
                          size="sm"
                          className="bg-emerald-600 text-white hover:bg-emerald-700"
                          onClick={() => updateStatus.mutate({ id: e.id, studentId: e.student_id, next: "approved" })}
                        >
                          <Check className="h-4 w-4" /> Grant access
                        </Button>
                        {e.status !== "rejected" && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => updateStatus.mutate({ id: e.id, studentId: e.student_id, next: "rejected" })}
                          >
                            <X className="h-4 w-4" /> Reject
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function LessonsManager({ courseId }: { courseId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: lessons = [] } = useQuery({
    queryKey: ["instructor-lessons", courseId],
    queryFn: async () => {
      const { data } = await supabase
        .from("course_lessons")
        .select("*")
        .eq("course_id", courseId)
        .order("position", { ascending: true });
      return (data ?? []) as Lesson[];
    },
  });

  const addLesson = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      if (!title.trim()) throw new Error("Add a lesson title");
      if (!file) throw new Error("Upload a video file");
      if (!file.type.startsWith("video/")) throw new Error("File must be a video");
      setUploading(true);
      try {
        const url = await uploadToBucket(file, user.id, `courses/${courseId}/lessons`);
        const nextPos = (lessons[lessons.length - 1]?.position ?? -1) + 1;
        const { error } = await supabase.from("course_lessons").insert({
          course_id: courseId,
          title: title.trim(),
          description: description.trim() || null,
          video_url: url,
          position: nextPos,
        });
        if (error) throw error;
      } finally {
        setUploading(false);
      }
    },
    onSuccess: () => {
      toast.success("Lesson added");
      setTitle("");
      setDescription("");
      setFile(null);
      qc.invalidateQueries({ queryKey: ["instructor-lessons", courseId] });
      qc.invalidateQueries({ queryKey: ["course-lessons", courseId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteLesson = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("course_lessons").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lesson removed");
      qc.invalidateQueries({ queryKey: ["instructor-lessons", courseId] });
      qc.invalidateQueries({ queryKey: ["course-lessons", courseId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      {lessons.length > 0 && (
        <div className="space-y-2">
          {lessons.map((l, i) => (
            <div key={l.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                {i + 1}
              </span>
              <p className="min-w-0 flex-1 truncate font-medium">{l.title}</p>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => deleteLesson.mutate(l.id)}
                className="text-destructive hover:text-destructive"
                aria-label="Delete lesson"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-4">
        <p className="mb-3 text-sm font-semibold">Add a new lesson</p>
        <div className="space-y-3">
          <Input
            placeholder="Lesson title (e.g. Introduction & setup)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
          />
          <Textarea
            placeholder="Short description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            maxLength={1000}
          />
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-background px-4 py-3 text-sm hover:bg-accent/50">
            <Upload className="h-4 w-4 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">
              {file ? file.name : "Choose a video file (MP4, WebM — max 50 MB)"}
            </span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <Button
            onClick={() => addLesson.mutate()}
            disabled={uploading || !title.trim() || !file}
            className="w-full"
            variant="hero"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {uploading ? "Uploading video…" : "Add lesson"}
          </Button>
        </div>
      </div>
    </div>
  );
}
