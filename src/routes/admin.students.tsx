import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowLeft, Users, Trash2, Mail, Calendar, IdCard, GraduationCap, BookOpen, Clock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { listStudentsAdmin, deleteStudentAdmin } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const ADMIN_EMAIL = "aiu25102048@student.aiu.edu.my";

export const Route = createFileRoute("/admin/students")({
  head: () => ({ meta: [{ title: "Registered Students — AIU Connect" }] }),
  component: AdminStudentsPage,
});

type Student = Awaited<ReturnType<typeof listStudentsAdmin>>[number];

function AdminStudentsPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.email === ADMIN_EMAIL;
  const qc = useQueryClient();

  const fetchStudents = useServerFn(listStudentsAdmin);
  const deleteStudent = useServerFn(deleteStudentAdmin);

  const [viewing, setViewing] = useState<Student | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Student | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/login" });
    else if (!isAdmin) navigate({ to: "/" });
  }, [loading, user, isAdmin, navigate]);

  const { data: students, isLoading } = useQuery({
    queryKey: ["admin-students"],
    enabled: !!user && isAdmin,
    queryFn: () => fetchStudents(),
  });

  const del = useMutation({
    mutationFn: (userId: string) => deleteStudent({ data: { userId } }),
    onSuccess: () => {
      toast.success("Student deleted");
      qc.invalidateQueries({ queryKey: ["admin-students"] });
      setConfirmDelete(null);
      setViewing(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loading || !user || !isAdmin) {
    return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 md:py-16">
      <Link to="/profile" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to profile
      </Link>

      <div className="flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
          <Users className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold md:text-4xl">Registered Students</h1>
          <p className="text-sm text-muted-foreground">
            {students ? `${students.length} ${students.length === 1 ? "student" : "students"} signed up` : "Loading…"}
          </p>
        </div>
      </div>

      <div className="glass mt-8 overflow-hidden rounded-3xl">
        {isLoading ? (
          <div className="p-10 text-center text-muted-foreground">Loading students…</div>
        ) : !students || students.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground">No students yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const initials = (s.full_name ?? s.email ?? "A").charAt(0).toUpperCase();
                  return (
                    <tr key={s.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary/30 to-primary/10 text-sm font-semibold text-primary">
                            {s.avatar_url ? (
                              <img src={s.avatar_url} alt="" className="h-full w-full object-cover" />
                            ) : initials}
                          </div>
                          <span className="font-medium">{s.full_name ?? "Unnamed"}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{s.email ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{s.student_id ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">{s.course_of_study ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(s.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => setViewing(s)}>View</Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setConfirmDelete(s)}
                            disabled={s.email === ADMIN_EMAIL}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Details dialog */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-lg">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>Student details</DialogTitle>
                <DialogDescription>Full information for this registered student.</DialogDescription>
              </DialogHeader>
              <div className="flex items-center gap-4 pt-2">
                <div className="grid h-16 w-16 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary/30 to-primary/10 text-xl font-bold text-primary">
                  {viewing.avatar_url ? (
                    <img src={viewing.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (viewing.full_name ?? viewing.email ?? "A").charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-display text-lg font-semibold">{viewing.full_name ?? "Unnamed"}</p>
                  <p className="text-sm text-muted-foreground">{viewing.email ?? "No email"}</p>
                </div>
              </div>
              <div className="grid gap-3 pt-3 text-sm">
                <DetailRow icon={Mail} label="Email" value={viewing.email ?? "—"} />
                <DetailRow icon={IdCard} label="Student ID" value={viewing.student_id ?? "—"} />
                <DetailRow icon={GraduationCap} label="Course of study" value={viewing.course_of_study ?? "—"} />
                <DetailRow icon={BookOpen} label="Year" value={viewing.year ?? "—"} />
                <DetailRow icon={Calendar} label="Joined" value={new Date(viewing.created_at).toLocaleString()} />
                <DetailRow icon={Clock} label="Last sign-in" value={viewing.last_sign_in_at ? new Date(viewing.last_sign_in_at).toLocaleString() : "Never"} />
                {viewing.bio && (
                  <div className="rounded-xl border border-border bg-muted/30 p-3">
                    <p className="mb-1 text-xs uppercase text-muted-foreground">Bio</p>
                    <p>{viewing.bio}</p>
                  </div>
                )}
              </div>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button variant="outline" onClick={() => setViewing(null)}>Close</Button>
                <Button
                  variant="destructive"
                  onClick={() => setConfirmDelete(viewing)}
                  disabled={viewing.email === ADMIN_EMAIL}
                >
                  <Trash2 className="h-4 w-4" /> Delete student
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm delete */}
      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this student?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes <b>{confirmDelete?.full_name ?? confirmDelete?.email}</b>, their profile, courses, events, products, RSVPs, likes, and comments. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={del.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={del.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (confirmDelete) del.mutate(confirmDelete.user_id);
              }}
            >
              {del.isPending ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function DetailRow({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-4 w-4 text-muted-foreground" />
      <div className="flex-1">
        <p className="text-xs uppercase text-muted-foreground">{label}</p>
        <p className="break-words">{value}</p>
      </div>
    </div>
  );
}
