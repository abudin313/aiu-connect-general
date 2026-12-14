import { Link, useNavigate } from "@tanstack/react-router";
import { Moon, Sun, LogOut, User as UserIcon, Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "./Logo";
import { Button } from "./ui/button";
import { useTheme } from "@/lib/theme";
import { useAuth } from "@/lib/auth-context";
import { NotificationBell } from "./NotificationBell";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/courses", label: "Courses" },
  { to: "/events", label: "Events" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/contact", label: "Contact" },
] as const;

export function Header() {
  const { theme, toggle } = useTheme();
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  return (
    <header className="glass-header sticky top-0 z-50 border-b border-border/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              activeProps={{ className: "rounded-lg px-3 py-2 text-sm font-medium text-primary bg-accent/60" }}
              activeOptions={{ exact: l.to === "/" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          {user ? (
            <>
              <NotificationBell />
              <Button variant="ghost" size="icon" onClick={() => navigate({ to: "/profile" })} aria-label="Profile" className="hidden md:inline-flex">
                <UserIcon className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => signOut()} aria-label="Sign out" className="hidden md:inline-flex">
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate({ to: "/login" })} className="hidden md:inline-flex">
                Sign in
              </Button>
              <Button variant="hero" size="sm" onClick={() => navigate({ to: "/signup" })} className="hidden md:inline-flex">
                Get started
              </Button>
            </>
          )}
          <Button variant="ghost" size="icon" onClick={() => setOpen((v) => !v)} aria-label="Menu" className="md:hidden">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border/60 bg-background/95 md:hidden">
          <nav className="container mx-auto flex flex-col gap-1 px-4 py-3">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2">
              {user ? (
                <>
                  <Button variant="outline" onClick={() => { setOpen(false); navigate({ to: "/profile" }); }}>Profile</Button>
                  <Button variant="ghost" onClick={() => { setOpen(false); signOut(); }}>Sign out</Button>
                </>
              ) : (
                <>
                  <Button variant="outline" onClick={() => { setOpen(false); navigate({ to: "/login" }); }}>Sign in</Button>
                  <Button variant="hero" onClick={() => { setOpen(false); navigate({ to: "/signup" }); }}>Get started</Button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
