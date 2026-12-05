import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatKES } from "@/lib/api";
import { useCart } from "@/lib/cart";
import { effectivePrice } from "@/lib/pricing";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const price = effectivePrice(product);
  const onSale = price < product.price;
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-border bg-card transition-shadow hover:shadow-card">
      <div className="relative aspect-square overflow-hidden bg-muted">
        <img src={product.image} alt={product.name} loading="lazy" width={800} height={800} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        {product.categoryName && <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-medium">{product.categoryName}</span>}
        {onSale && <span className="absolute right-3 top-3 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">Sale</span>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-lg font-semibold leading-snug">{product.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-center justify-between pt-4">
          <div>
            <span className="font-bold">{formatKES(price)}</span>
            {onSale && <span className="ml-2 text-sm text-muted-foreground line-through">{formatKES(product.price)}</span>}
          </div>
          <Button size="sm" variant="gold" disabled={!product.inStock} onClick={() => { add(product); toast.success(`${product.name} added to cart`); }}>
            <ShoppingCart className="h-4 w-4" /> {product.inStock ? "Add" : "Sold out"}
          </Button>
        </div>
      </div>
    </article>
  );
}
