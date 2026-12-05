import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CartItem, Product } from "./types";
import { cartTotal } from "./pricing";

export { cartTotal };

interface CartCtx {
  items: CartItem[];
  add: (p: Product) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  sync: (latest: Product[]) => void;
  count: number;
  total: number;
}

const Ctx = createContext<CartCtx | null>(null);
const KEY = "mymarket-cart";


export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // Drop items saved before products moved to the database (old ids were not UUIDs).
      if (raw) setItems((JSON.parse(raw) as CartItem[]).filter((i) => /^[0-9a-f-]{36}$/.test(i.product.id)));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, loaded]);

  const value = useMemo<CartCtx>(() => ({
    items,
    add: (p) =>
      setItems((prev) => {
        const f = prev.find((i) => i.product.id === p.id);
        return f
          ? prev.map((i) => (i.product.id === p.id ? { ...i, quantity: i.quantity + 1 } : i))
          : [...prev, { product: p, quantity: 1 }];
      }),
    setQty: (id, qty) =>
      setItems((prev) =>
        qty < 1 ? prev.filter((i) => i.product.id !== id) : prev.map((i) => (i.product.id === id ? { ...i, quantity: qty } : i)),
      ),
    remove: (id) => setItems((prev) => prev.filter((i) => i.product.id !== id)),
    clear: () => setItems([]),
    // Refresh saved items with current prices/stock and drop products that are gone.
    sync: (latest) =>
      setItems((prev) => {
        const next = prev.flatMap((i) => {
          const p = latest.find((x) => x.id === i.product.id);
          return p ? [{ product: p, quantity: Math.min(i.quantity, Math.max(p.stock, 1)) }] : [];
        });
        return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
      }),
    count: items.reduce((s, i) => s + i.quantity, 0),
    total: cartTotal(items),
  }), [items]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart must be used within CartProvider");
  return c;
}
