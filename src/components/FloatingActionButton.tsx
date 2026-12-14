import { useLocation, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";

export function FloatingActionButton() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Hide on auth pages and post-create pages
  if (
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/reset-password") ||
    pathname.endsWith("/new") ||
    pathname.startsWith("/profile/edit")
  ) {
    return null;
  }

  const target = pathname.startsWith("/events")
    ? "/events/new"
    : pathname.startsWith("/marketplace")
      ? "/marketplace/new"
      : "/courses/new";

  const label = pathname.startsWith("/events")
    ? "Post event"
    : pathname.startsWith("/marketplace")
      ? "List product"
      : "Post course";

  return (
    <button
      onClick={() => {
        if (!user) {
          toast.info("Sign in to post");
          navigate({ to: "/login" });
          return;
        }
        navigate({ to: target });
      }}
      aria-label={label}
      className="fixed bottom-20 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-gradient-primary text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 active:scale-95 md:bottom-6 md:right-8"
    >
      <Plus className="h-6 w-6" />
    </button>
  );
}
