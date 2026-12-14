import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Wallet, QrCode, Phone, ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/u/$userId")({
  head: () => ({ meta: [{ title: "Seller — AIU Connect" }] }),
  component: SellerProfilePage,
});

function SellerProfilePage() {
  const { userId } = Route.useParams();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["public-profile", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("full_name, avatar_url, bio, course_of_study, year, payment_method, payment_account, payment_qr_url")
        .eq("user_id", userId)
        .maybeSingle();
      return data;
    },
  });

  const { data: listings } = useQuery({
    queryKey: ["seller-listings", userId],
    queryFn: async () => {
      const { data } = await supabase
        .from("products")
        .select("id, title, price, images, contact, category")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  if (isLoading) return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  if (!profile) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">Seller not found.</p>
        <Button asChild className="mt-4"><Link to="/marketplace">Browse marketplace</Link></Button>
      </div>
    );
  }

  const initials = (profile.full_name ?? "A").charAt(0).toUpperCase();
  const contacts = Array.from(new Set((listings ?? []).map((l) => l.contact).filter((c): c is string => !!c)));

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 md:py-16">
      <Link to="/marketplace" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Marketplace
      </Link>

      <div className="glass flex flex-col items-center gap-6 rounded-3xl p-6 md:flex-row md:items-start md:p-8">
        <div className="grid h-24 w-24 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary/60 text-4xl font-bold text-primary-foreground">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} alt="" className="h-full w-full rounded-2xl object-cover" />
          ) : initials}
        </div>
        <div className="flex-1 text-center md:text-left">
          <h1 className="font-display text-3xl font-bold">{profile.full_name ?? "AIU Student"}</h1>
          <div className="mt-2 flex flex-wrap justify-center gap-2 md:justify-start">
            {profile.course_of_study && <span className="rounded-full bg-accent px-3 py-1 text-xs">{profile.course_of_study}</span>}
            {profile.year && <span className="rounded-full bg-accent px-3 py-1 text-xs">Year {profile.year}</span>}
          </div>
          {profile.bio && <p className="mt-3 text-sm text-muted-foreground">{profile.bio}</p>}
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="glass rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Phone className="h-4 w-4" /> Contact</div>
          {contacts.length ? (
            <ul className="space-y-1 text-sm">
              {contacts.map((c) => (
                <li key={c} className="break-all">
                  <a href={`https://wa.me/${c.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="text-primary hover:underline">{c}</a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No contact details listed yet.</p>
          )}
        </div>

        <div className="glass rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Wallet className="h-4 w-4" /> Payment</div>
          {profile.payment_method || profile.payment_account || profile.payment_qr_url ? (
            <div className="space-y-2 text-sm">
              {profile.payment_method && <p><span className="font-medium">Method:</span> {profile.payment_method}</p>}
              {profile.payment_account && <p className="break-all"><span className="font-medium">Account:</span> {profile.payment_account}</p>}
              {profile.payment_qr_url && (
                <div>
                  <div className="mb-1 flex items-center gap-1 text-xs text-muted-foreground"><QrCode className="h-3 w-3" /> QR</div>
                  <img src={profile.payment_qr_url} alt="QR" className="h-32 w-32 rounded-lg border bg-white object-contain" />
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No default payment set — check individual listings.</p>
          )}
        </div>
      </div>

      <h2 className="mt-10 font-display text-xl font-bold">Listings ({listings?.length ?? 0})</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {(listings ?? []).map((l) => {
          const imgs = (l.images as string[] | null) ?? [];
          return (
            <Link key={l.id} to="/marketplace/$id" params={{ id: l.id }} className="glass overflow-hidden rounded-2xl transition hover:scale-[1.02]">
              <div className="aspect-square bg-muted">
                {imgs[0] ? <img src={imgs[0]} alt={l.title} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-muted-foreground"><ShoppingBag className="h-8 w-8" /></div>}
              </div>
              <div className="p-3">
                <p className="text-xs text-primary">{l.category}</p>
                <p className="line-clamp-1 text-sm font-medium">{l.title}</p>
                <p className="text-sm font-bold">RM {Number(l.price).toFixed(0)}</p>
              </div>
            </Link>
          );
        })}
        {(listings ?? []).length === 0 && (
          <p className="col-span-full text-sm text-muted-foreground">This seller has no active listings.</p>
        )}
      </div>
    </div>
  );
}
