import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQuery } from "@tanstack/react-query";
import { DEFAULT_WHATSAPP, formatKES, whatsappLink } from "@/lib/api";
import { storefrontQuery } from "@/lib/products-query";
import { useCart } from "@/lib/cart";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & WhatsApp Orders — My Market" },
      { name: "description", content: "Reach My Market or place your order directly on WhatsApp." },
      { property: "og:title", content: "Contact & WhatsApp Orders — My Market" },
      { property: "og:description", content: "Place your order directly on WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Contact,
});

function Contact() {
  const { items, total } = useCart();
  const { data } = useQuery(storefrontQuery);
  const wa = data?.content?.whatsapp_number ?? DEFAULT_WHATSAPP;
  const [form, setForm] = useState({ name: "", location: "", message: "" });

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const cart = items.length
      ? `\n\nMy cart:\n${items.map((i) => `• ${i.product.name} x${i.quantity}`).join("\n")}\nTotal: ${formatKES(total)}`
      : "";
    const text = `Hello My Market,\nName: ${form.name}\nLocation: ${form.location}\n\n${form.message}${cart}`;
    window.open(whatsappLink(text, wa), "_blank");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="text-4xl font-bold md:text-5xl">Get in touch</h1>
      <p className="mt-3 text-muted-foreground">Send us a message and we'll reply on WhatsApp — the fastest way to order.</p>
      <div className="mt-10 grid gap-10 md:grid-cols-[1fr_1.4fr]">
        <div className="space-y-6">
          {[[Phone, "Phone", data?.content?.contact_phone || `+${wa}`], [MapPin, "Showroom", data?.content?.location ?? "Nairobi, Kenya"], [MessageCircle, "WhatsApp", "Replies within the hour"]].map(([I, t, d]) => {
            const Icon = I as typeof Phone;
            return (
              <div key={t as string} className="flex gap-4">
                <span className="grid h-11 w-11 place-items-center rounded-md bg-secondary"><Icon className="h-5 w-5 text-accent" /></span>
                <div><p className="font-semibold">{t as string}</p><p className="text-sm text-muted-foreground">{d as string}</p></div>
              </div>
            );
          })}
        </div>
        <form onSubmit={send} className="space-y-4 rounded-lg border border-border bg-card p-6">
          <Input required placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input placeholder="Delivery location (e.g. Westlands)" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          <Textarea required rows={5} placeholder="What would you like to order or ask?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          {items.length > 0 && <p className="text-sm text-muted-foreground">Your cart ({items.length} item{items.length > 1 && "s"}, {formatKES(total)}) will be included.</p>}
          <Button type="submit" variant="whatsapp" size="lg" className="w-full"><MessageCircle className="h-4 w-4" /> Send via WhatsApp</Button>
        </form>
      </div>
    </div>
  );
}
