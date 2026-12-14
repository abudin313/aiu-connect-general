import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/my-orders")({
  head: () => ({ meta: [{ title: "My Orders — AIU Connect" }] }),
  component: MyOrdersPage,
});

type OrderRow = {
  id: string;
  status: string;
  created_at: string;
  seller_id: string;
  product?: { id: string; title: string; price: number; images: unknown } | null;
  seller?: { full_name: string | null; avatar_url: string | null } | null;
};

const TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "proof_submitted", label: "Proof submitted" },
  { id: "confirmed", label: "Confirmed" },
  { id: "cancelled", label: "Cancelled" },
] as const;

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-muted text-muted-foreground",
  proof_submitted: "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200",
  confirmed: "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
  cancelled: "bg-red-100 text-red-900 dark:bg-red-500/20 dark:text-red-200",
};

function MyOrdersPage() {
  return <OrdersList mode="buyer" />;
}

export function OrdersList({ mode }: { mode: "buyer" | "seller" }) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("all");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/login" });
  }, [loading, user, navigate]);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["my-orders", mode, user?.id],
    enabled: !!user,
    queryFn: async () => {
      const col = mode === "buyer" ? "buyer_id" : "seller_id";
      const { data: rows } = await supabase
        .from("orders")
        .select("id, status, created_at, buyer_id, seller_id, product_id")
        .eq(col, user!.id)
        .order("created_at", { ascending: false });
      if (!rows?.length) return [] as OrderRow[];
      const productIds = [...new Set(rows.map((r) => r.product_id))];
      const otherIds = [...new Set(rows.map((r) => (mode === "buyer" ? r.seller_id : r.buyer_id)))];
      const [{ data: products }, { data: profiles }] = await Promise.all([
        supabase.from("products").select("id,title,price,images").in("id", productIds),
        supabase.from("profiles").select("user_id,full_name,avatar_url").in("user_id", otherIds),
      ]);
      const pMap = new Map((products ?? []).map((p) => [p.id, p]));
      const proMap = new Map((profiles ?? []).map((p) => [p.user_id, p]));
      return rows.map((r) => ({
        id: r.id,
        status: r.status,
        created_at: r.created_at,
        seller_id: r.seller_id,
        product: pMap.get(r.product_id) ?? null,
        seller: proMap.get(mode === "buyer" ? r.seller_id : r.buyer_id) ?? null,
      })) as OrderRow[];
    },
  });

  const filtered = tab === "all" ? orders : orders.filter((o) => o.status === tab);

  return (
    <div className="container mx-auto max-w-4xl px-4 py-10 md:py-16">
      <h1 className="font-display text-3xl font-bold md:text-4xl">
        {mode === "buyer" ? "My Orders" : "My Sales"}
      </h1>
      <p className="mt-1 text-muted-foreground">
        {mode === "buyer" ? "Orders you've placed." : "Orders for your listings."}
      </p>

      <div className="mt-6 flex flex-wrap gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {isLoading ? (
          <p className="text-center text-muted-foreground">Loading…</p>
        ) : filtered.length === 0 ? (
          <div className="glass rounded-3xl p-10 text-center text-muted-foreground">
            {mode === "buyer"
              ? "You haven't bought anything yet. Browse the marketplace!"
              : "No orders yet. Your listings are live!"}
            <div className="mt-4">
              <Button asChild variant="hero"><Link to="/marketplace">Go to marketplace</Link></Button>
            </div>
          </div>
        ) : (
          filtered.map((o) => {
            const img = Array.isArray(o.product?.images) ? (o.product?.images?.[0] as string | undefined) : undefined;
            return (
              <div key={o.id} className="glass flex flex-col gap-4 rounded-2xl p-4 md:flex-row md:items-center">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
                  {img ? (
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center text-muted-foreground"><ShoppingBag className="h-5 w-5" /></div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">{o.product?.title ?? "Listing"}</h3>
                  <p className="text-sm text-muted-foreground">
                    {mode === "buyer" ? "Seller" : "Buyer"}: {o.seller?.full_name ?? "—"} ·{" "}
                    {new Date(o.created_at).toLocaleDateString()}
                  </p>
                  <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[o.status] ?? ""}`}>
                    {o.status.replace("_", " ")}
                  </span>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/orders/$id" params={{ id: o.id }}>View order</Link>
                </Button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
