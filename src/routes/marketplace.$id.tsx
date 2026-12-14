import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ShoppingBag, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { ProductInteractions } from "@/components/ProductInteractions";
import { BuyModal } from "@/components/BuyModal";

export const Route = createFileRoute("/marketplace/$id")({
  head: () => ({ meta: [{ title: "Listing — AIU Connect" }] }),
  component: ProductDetailPage,
});

function ProductDetailPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [active, setActive] = useState(0);
  const [buyOpen, setBuyOpen] = useState(false);

  const { data: product, isLoading } = useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Listing removed");
      qc.invalidateQueries({ queryKey: ["products-list"] });
      navigate({ to: "/marketplace" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="container mx-auto px-4 py-20 text-center text-muted-foreground">Loading…</div>;
  if (!product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-muted-foreground">Listing not found.</p>
        <Button asChild className="mt-4"><Link to="/marketplace">Browse marketplace</Link></Button>
      </div>
    );
  }
  const images = (product.images as string[] | null) ?? [];
  const isOwner = user?.id === product.user_id;

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 md:py-16">
      <Link to="/marketplace" className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All listings
      </Link>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <div className="glass aspect-square overflow-hidden rounded-3xl bg-muted">
            {images[active] ? (
              <img src={images[active]} alt={product.title} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center bg-secondary text-muted-foreground"><ShoppingBag className="h-16 w-16" /></div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {images.map((src, i) => (
                <button key={src} onClick={() => setActive(i)} className={`aspect-square overflow-hidden rounded-xl border-2 ${i === active ? "border-primary" : "border-transparent"}`}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="glass rounded-3xl p-6 md:p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{product.category}</p>
          <h1 className="mt-1 font-display text-3xl font-bold">{product.title}</h1>
          {product.condition && <span className="mt-2 inline-block rounded-full bg-accent px-2.5 py-1 text-xs font-medium">{product.condition}</span>}
          <p className="mt-4 font-display text-4xl font-bold text-primary">RM {Number(product.price).toFixed(0)}</p>
          {product.description && <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed">{product.description}</p>}
          {!isOwner && user && (
            <Button
              onClick={() => setBuyOpen(true)}
              variant="hero"
              size="lg"
              className="mt-6 w-full"
            >
              <ShoppingCart className="h-4 w-4" /> Buy now
            </Button>
          )}
          {!isOwner && !user && (
            <Button asChild variant="hero" size="lg" className="mt-6 w-full">
              <Link to="/login">Sign in to buy</Link>
            </Button>
          )}
          {isOwner && (
            <div className="mt-6 flex justify-end">
              <Button variant="ghost" onClick={() => del.mutate()} disabled={del.isPending} className="text-destructive hover:text-destructive">
                <Trash2 className="h-4 w-4" /> Remove listing
              </Button>
            </div>
          )}
        </div>
      </div>

      <ProductInteractions productId={product.id} />

      <div className="mt-6">
        <Button asChild variant="outline" size="sm">
          <Link to="/u/$userId" params={{ userId: product.user_id }}>View seller profile & contact</Link>
        </Button>
      </div>

      <BuyModal
        open={buyOpen}
        onOpenChange={setBuyOpen}
        product={{
          id: product.id,
          title: product.title,
          price: Number(product.price),
          user_id: product.user_id,
          payment_method: (product as { payment_method?: string | null }).payment_method ?? null,
          payment_account: (product as { payment_account?: string | null }).payment_account ?? null,
          payment_qr_url: (product as { payment_qr_url?: string | null }).payment_qr_url ?? null,
        }}
      />
    </div>
  );
}
