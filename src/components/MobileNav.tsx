import { Link } from "@tanstack/react-router";
import { Home, BookOpen, Calendar, ShoppingBag, User } from "lucide-react";

const items = [
  { to: "/", label: "Home", icon: Home },
  { to: "/courses", label: "Courses", icon: BookOpen },
  { to: "/events", label: "Events", icon: Calendar },
  { to: "/marketplace", label: "Market", icon: ShoppingBag },
  { to: "/profile", label: "Me", icon: User },
] as const;

export function MobileNav() {
  return (
    <nav className="glass-header fixed inset-x-0 bottom-0 z-40 border-t border-border/60 md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {items.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex h-16 min-h-[44px] flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground transition-colors"
              activeProps={{ className: "flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-medium text-primary" }}
              activeOptions={{ exact: to === "/" }}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
