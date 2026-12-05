import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Minus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createOrder, DEFAULT_WHATSAPP, formatKES, whatsappLink } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { effectivePrice } from "@/lib/pricing";
import { storefrontQuery } from "@/lib/products-query";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Your Cart — My Market" },
      { name: "description", content: "Review your cart and place your order." },
      { property: "og:title", content: "Your Cart — My Market" },
      { property: "og:description", content: "Review your cart and place your order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CartPage,
});

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  phone: z.string().trim().regex(/^(\+?254|0)?[17]\d{8}$/, "Enter a valid Kenyan phone number"),
  location: z.string().trim().max(200),
});

function CartPage() {
  const { items, setQty, remove, total, clear, sync } = useCart();
  const { session } = useAuth();
  const { data } = useQuery(storefrontQuery);
  const wa = data?.content?.whatsapp_number ?? DEFAULT_WHATSAPP;
  const [form, setForm] = useState({ name: "", phone: "", location: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<{ number: number; total: number; link: string } | null>(null);

  useEffect(() => { if (data) sync(data.products); }, [data, sync]);
  useEffect(() => {
    const m = session?.user.user_metadata as { full_name?: string; phone?: string } | undefined;
    if (m) setForm((f) => ({ ...f, name: f.name || m.full_name || "", phone: f.phone || m.phone || "" }));
  }, [session]);

  if (placed)
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-whatsapp" />
        <h1 className="mt-4 text-3xl font-bold">Order #{placed.number} received</h1>
        <p className="mt-3 text-muted-foreground">Total {formatKES(placed.total)}. We'll call you to confirm delivery. You can also send the order to us on WhatsApp.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild variant="whatsapp"><a href={placed.link} target="_blank" rel="noreferrer">Send on WhatsApp</a></Button>
          <Button asChild variant="outline"><Link to="/products">Keep shopping</Link></Button>
        </div>
      </div>
    );

  if (!items.length)
    return (
      <div className="mx-auto max-w-xl px-4 py-32 text-center">
        <h1 className="text-3xl font-bold">Your cart is empty</h1>
        <p className="mt-3 text-muted-foreground">Discover bags, tables and sofas you'll love.</p>
        <Button asChild variant="gold" className="mt-8"><Link to="/products">Browse products</Link></Button>
      </div>
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = schema.safeParse(form);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [i.path[0] as string, i.message])));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const res = await createOrder({ customer: r.data, items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })) });
      const msg = `Hello My Market, I've placed order #${res.order_number}:\n${items.map((i) => `• ${i.product.name} x${i.quantity}`).join("\n")}\nTotal: ${formatKES(res.total)}\nName: ${r.data.name}\nPhone: ${r.data.phone}\nLocation: ${r.data.location}`;
      setPlaced({ number: res.order_number, total: res.total, link: whatsappLink(msg, wa) });
      clear();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not place order");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold">Shopping cart</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <ul className="h-fit divide-y divide-border rounded-lg border border-border bg-card">
          {items.map(({ product: p, quantity }) => (
            <li key={p.id} className="flex gap-4 p-4">
              <img src={p.image} alt={p.name} className="h-24 w-24 rounded-md object-cover" />
              <div className="flex flex-1 flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-sm text-muted-foreground">{formatKES(effectivePrice(p))}{p.stock <= 3 && p.stock > 0 && ` · only ${p.stock} left`}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center rounded-md border border-border">
                    <button aria-label="Decrease" className="grid h-9 w-9 place-items-center hover:bg-muted" onClick={() => setQty(p.id, quantity - 1)}><Minus className="h-4 w-4" /></button>
                    <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
                    <button aria-label="Increase" disabled={quantity >= p.stock} className="grid h-9 w-9 place-items-center hover:bg-muted disabled:opacity-40" onClick={() => setQty(p.id, quantity + 1)}><Plus className="h-4 w-4" /></button>
                  </div>
                  <span className="w-28 text-right font-bold">{formatKES(effectivePrice(p) * quantity)}</span>
                  <button aria-label="Remove" className="text-muted-foreground hover:text-destructive" onClick={() => remove(p.id)}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <form onSubmit={submit} className="h-fit space-y-3 rounded-lg border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Order summary</h2>
          <div className="flex justify-between text-sm"><span>Subtotal</span><span>{formatKES(total)}</span></div>
          <div className="flex justify-between text-sm text-muted-foreground"><span>Delivery</span><span>Confirmed by phone</span></div>
          <div className="flex justify-between border-t border-border pt-3 text-lg font-bold"><span>Total</span><span>{formatKES(total)}</span></div>
          <div className="space-y-3 pt-2">
            <div><Input placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />{errors["name"] && <p className="mt-1 text-xs text-destructive">{errors["name"]}</p>}</div>
            <div><Input placeholder="Phone (e.g. 0712 345 678)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\s/g, "") })} />{errors["phone"] && <p className="mt-1 text-xs text-destructive">{errors["phone"]}</p>}</div>
            <Input placeholder="Delivery location (e.g. Westlands)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <Button type="submit" variant="gold" size="lg" className="w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Place order</Button>
          {!session && <p className="text-center text-xs text-muted-foreground"><Link to="/auth" className="underline">Sign in</Link> to track your orders.</p>}
          <button type="button" onClick={clear} className="w-full text-sm text-muted-foreground hover:text-foreground">Clear cart</button>
        </form>
      </div>
    </div>
  );
}
