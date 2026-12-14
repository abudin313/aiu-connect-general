import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Search, ShoppingBag, Plus, Phone } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

const CATEGORIES = ["All", "Books", "Electronics", "Clothing", "Food", "Services", "Other"] as const;

export const Route = createFileRoute("/marketplace/")({
  head: () => ({
    meta: [
      { title: "Marketplace — AIU Connect" },
      { name: "description", content: "Buy and sell with fellow AIU students — books, electronics, clothing, food, services." },
      { property: "og:title", content: "Marketplace — AIU Connect" },
      { property: "og:url", content: "/marketplace" },
    ],
    links: [{ rel: "canonical", href: "/marketplace" }],
  }),
  component: MarketplacePage,
});

function MarketplacePage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [maxPrice, setMaxPrice] = useState(2000);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["products-list"],
    queryFn: async () => {
      const { data } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  useEffect(() => {
    const ch = supabase
      .channel("products-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => {
        qc.invalidateQueries({ queryKey: ["products-list"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const filtered = (data ?? []).filter((p) => {
    if (cat !== "All" && p.category !== cat) return false;
    if (Number(p.price) > maxPrice) return false;
    if (q && !p.title.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="container mx-auto px-4 py-10 md:py-16">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Buy & sell</p>
          <h1 className="font-display text-4xl font-bold md:text-5xl">Marketplace</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">Trusted listings from fellow AIU students.</p>
        </div>
        <Button asChild variant="hero" size="lg">
          <Link to="/marketplace/new"><Plus className="h-4 w-4" /> List a product</Link>
        </Button>
      </div>

      <div className="mb-6 grid gap-3 md:grid-cols-[1fr_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the marketplace…" className="h-12 w-full rounded-xl border border-input bg-card pl-10 pr-4 text-sm" />
        </div>
        <div className="glass flex items-center gap-3 rounded-xl px-4">
          <span className="text-xs text-muted-foreground">Max RM</span>
          <input type="range" min={50} max={5000} step={50} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-32 accent-primary" />
          <span className="text-sm font-semibold tabular-nums">{maxPrice}</span>
        </div>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-full border px-4 py-1.5 text-xs font-medium ${cat === c ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent"}`}>
            {c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="glass animate-pulse rounded-2xl">
              <div className="aspect-square bg-muted" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-3/4 rounded bg-muted" />
                <div className="h-3 w-1/2 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-3xl p-16 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-muted-foreground/50" />
          <h3 className="mt-4 font-display text-xl font-semibold">Nothing matches yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Try adjusting your filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((p) => {
            const imgs = (p.images as string[] | null) ?? [];
            return (
              <Link key={p.id} to="/marketplace/$id" params={{ id: p.id }} className="group glass overflow-hidden rounded-2xl transition-all hover:-translate-y-1">
                <div className="aspect-square bg-muted">
                  {imgs[0] ? (
                    <img src={imgs[0]} alt={p.title} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                  ) : (
                    <div className="grid h-full place-items-center bg-secondary text-muted-foreground">
                      <ShoppingBag className="h-8 w-8" />
                    </div>
                  )}
                </div>
                <div className="space-y-1 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium uppercase tracking-wider text-primary">{p.category}</span>
                    {p.condition && <span className="rounded-full bg-accent px-1.5 py-0.5 text-[10px]">{p.condition}</span>}
                  </div>
                  <h3 className="line-clamp-1 text-sm font-semibold">{p.title}</h3>
                  <div className="flex items-center justify-between">
                    <p className="font-display font-bold text-primary">RM {Number(p.price).toFixed(0)}</p>
                    {p.contact && (
                      <span className="text-muted-foreground"><Phone className="h-3.5 w-3.5" /></span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
