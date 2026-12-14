import { Link } from "@tanstack/react-router";
import { Instagram, Facebook, Twitter, Linkedin, Mail, Pencil } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Logo } from "./Logo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

const ADMIN_EMAIL = "aiu25102048@student.aiu.edu.my";

const SOCIALS = [
  { id: "instagram", Icon: Instagram, label: "Instagram" },
  { id: "facebook", Icon: Facebook, label: "Facebook" },
  { id: "twitter", Icon: Twitter, label: "Twitter / X" },
  { id: "linkedin", Icon: Linkedin, label: "LinkedIn" },
  { id: "email", Icon: Mail, label: "Email (mailto:)" },
] as const;

export function Footer() {
  const { user } = useAuth();
  const isAdmin = user?.email === ADMIN_EMAIL;
  const [open, setOpen] = useState(false);
  const qc = useQueryClient();

  const { data: links } = useQuery({
    queryKey: ["social-links"],
    queryFn: async () => {
      const { data } = await supabase.from("social_links").select("id,url");
      const map: Record<string, string> = {};
      (data ?? []).forEach((r: { id: string; url: string }) => { map[r.id] = r.url; });
      return map;
    },
  });

  const [draft, setDraft] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: async (values: Record<string, string>) => {
      const rows = SOCIALS.map((s) => ({ id: s.id, url: values[s.id] ?? "", updated_at: new Date().toISOString() }));
      const { error } = await supabase.from("social_links").upsert(rows);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Social links updated");
      qc.invalidateQueries({ queryKey: ["social-links"] });
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openEditor = () => {
    setDraft({ ...(links ?? {}) });
    setOpen(true);
  };

  const hrefFor = (id: string, url: string) => {
    if (!url) return undefined;
    if (id === "email") return url.startsWith("mailto:") ? url : `mailto:${url}`;
    return url;
  };

  return (
    <footer className="mt-24 border-t border-border/60 bg-card/40">
      <div className="container mx-auto grid gap-10 px-4 py-12 md:grid-cols-4">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-xs text-sm text-muted-foreground">
            The official student community hub for Albukhary International University.
          </p>
          <div className="flex items-center gap-2 pt-2">
            {SOCIALS.map(({ id, Icon, label }) => {
              const url = links?.[id] ?? "";
              const href = hrefFor(id, url);
              const className = "grid h-9 w-9 place-items-center rounded-lg border border-border bg-background transition-colors hover:bg-accent hover:text-primary";
              return href ? (
                <a key={id} href={href} target={id === "email" ? undefined : "_blank"} rel="noopener noreferrer" className={className} aria-label={label}>
                  <Icon className="h-4 w-4" />
                </a>
              ) : (
                <span key={id} className={`${className} opacity-40`} aria-label={`${label} (not set)`} title={isAdmin ? "Click edit to add a link" : `${label} not set`}>
                  <Icon className="h-4 w-4" />
                </span>
              );
            })}
            {isAdmin && (
              <button
                onClick={openEditor}
                className="ml-1 grid h-9 w-9 place-items-center rounded-lg border border-dashed border-primary/60 text-primary transition-colors hover:bg-primary/10"
                aria-label="Edit social links"
                title="Edit social links"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Explore</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/courses" className="hover:text-primary">Courses</Link></li>
            <li><Link to="/events" className="hover:text-primary">Events</Link></li>
            <li><Link to="/marketplace" className="hover:text-primary">Marketplace</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Community</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/contact" className="hover:text-primary">Contact</Link></li>
            <li><Link to="/profile" className="hover:text-primary">My Profile</Link></li>
            <li><a href="#" className="hover:text-primary">Code of Conduct</a></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">University</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>Jalan Tun Abdul Razak</li>
            <li>05200 Alor Setar, Kedah</li>
            <li>Malaysia</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/60 py-5">
        <div className="container mx-auto flex flex-col items-center justify-between gap-2 px-4 text-xs text-muted-foreground md:flex-row">
          <p>© {new Date().getFullYear()} AIU Connect. Connecting Albukhary Students.</p>
          <p>Built with ❤️ for AIU students.</p>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit social links</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {SOCIALS.map(({ id, label }) => (
              <div key={id} className="space-y-1">
                <Label htmlFor={`social-${id}`}>{label}</Label>
                <Input
                  id={`social-${id}`}
                  placeholder={id === "email" ? "you@example.com" : "https://..."}
                  value={draft[id] ?? ""}
                  onChange={(e) => setDraft((d) => ({ ...d, [id]: e.target.value }))}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate(draft)} disabled={save.isPending}>
              {save.isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </footer>
  );
}
