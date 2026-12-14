import { createFileRoute, Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { LogOut, BookOpen, Calendar, ShoppingBag, Pencil, Users, ShoppingCart, Store } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

const ADMIN_EMAIL = "aiu25102048@student.aiu.edu.my";

export const Route = createFileRoute("/profile")({
  head: () => ({ meta: [{ title: "My Profile — AIU Connect" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.rpc("get_my_profile");
      return (Array.isArray(data) ? data[0] : data) ?? null;
    },
  });

  const { data: counts } = useQuery({
    queryKey: ["profile-counts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [c, e, p] = await Promise.all([
        supabase.from("courses").select("id", { count: "exact", head: true }).eq("user_id", user!.id),
        supabase.from("events").select("id", { count: "exact", head: true }).eq("user_id", user!.id),
        supabase.from("products").select("id", { count: "exact", head: true }).eq("user_id", user!.id),
      ]);
      return { courses: c.count ?? 0, events: e.count ?? 0, products: p.count ?? 0 };
    },
  });

  if (loading || !user) {
    return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  }

  if (pathname.startsWith("/profile/edit")) {
    return <Outlet />;
  }

  const initials = (profile?.full_name ?? user.email ?? "A").charAt(0).toUpperCase();

  return (
    <div className="container mx-auto px-4 py-10 md:py-16">
      <div className="rounded-3xl border border-[oklch(0.75_0.13_195)]/40 bg-gradient-to-br from-[oklch(0.95_0.05_195)] to-[oklch(0.85_0.10_200)] p-6 shadow-lg md:p-10 dark:from-[oklch(0.35_0.08_195)] dark:to-[oklch(0.25_0.10_200)]">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
          <div className="grid h-24 w-24 place-items-center rounded-2xl bg-gradient-to-br from-[oklch(0.78_0.13_195)] to-[oklch(0.55_0.14_205)] text-4xl font-bold text-white shadow-[0_10px_30px_-10px_oklch(0.65_0.14_200/0.6)]">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="h-full w-full rounded-2xl object-cover" />
            ) : initials}
          </div>
          <div className="flex-1 text-center md:text-left">
            <h1 className="font-display text-3xl font-bold text-[oklch(0.35_0.10_200)] dark:text-[oklch(0.92_0.08_195)]">{profile?.full_name ?? "AIU Student"}</h1>
            <p className="text-sm text-[oklch(0.45_0.08_200)] dark:text-[oklch(0.80_0.06_195)]">{user.email}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 md:justify-start">
              {profile?.student_id && <Pill>ID: {profile.student_id}</Pill>}
              {profile?.course_of_study && <Pill>{profile.course_of_study}</Pill>}
              {profile?.year && <Pill>Year {profile.year}</Pill>}
            </div>
            {profile?.bio && <p className="mt-3 text-sm">{profile.bio}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="border-[oklch(0.65_0.14_200)] text-[oklch(0.45_0.14_200)] hover:bg-[oklch(0.85_0.10_200)]/40">
              <Link to="/profile/edit"><Pencil className="h-4 w-4" /> Edit</Link>
            </Button>
            <Button asChild variant="outline" className="border-[oklch(0.65_0.14_200)] text-[oklch(0.45_0.14_200)] hover:bg-[oklch(0.85_0.10_200)]/40">
              <Link to="/my-orders"><ShoppingCart className="h-4 w-4" /> My Orders</Link>
            </Button>
            <Button asChild variant="outline" className="border-[oklch(0.65_0.14_200)] text-[oklch(0.45_0.14_200)] hover:bg-[oklch(0.85_0.10_200)]/40">
              <Link to="/my-sales"><Store className="h-4 w-4" /> My Sales</Link>
            </Button>
            {user.email === ADMIN_EMAIL && (
              <Button asChild variant="outline" className="border-[oklch(0.65_0.14_200)] text-[oklch(0.45_0.14_200)] hover:bg-[oklch(0.85_0.10_200)]/40">
                <Link to="/admin/students"><Users className="h-4 w-4" /> Students</Link>
              </Button>
            )}
            <Button variant="ghost" onClick={signOut} className="text-[oklch(0.45_0.14_200)] hover:bg-[oklch(0.85_0.10_200)]/40"><LogOut className="h-4 w-4" /> Sign out</Button>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Stat icon={BookOpen} label="My Courses" value={counts?.courses ?? 0} />
        <Stat icon={Calendar} label="My Events" value={counts?.events ?? 0} />
        <Stat icon={ShoppingBag} label="My Listings" value={counts?.products ?? 0} />
      </div>
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">{children}</span>;
}

function Stat({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number }) {
  return (
    <div className="glass flex items-center gap-4 rounded-2xl p-6">
      <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="font-display text-2xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
