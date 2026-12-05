import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, ShieldCheck, Truck, Hammer } from "lucide-react";
import hero from "@/assets/hero.jpg";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/ProductCard";
import { storefrontQuery } from "@/lib/products-query";
import { effectivePrice } from "@/lib/pricing";
import type { getStorefront } from "@/lib/catalog.functions";

export const Route = createFileRoute("/")({
  loader: ({ context }): Promise<Awaited<ReturnType<typeof getStorefront>>> => context.queryClient.ensureQueryData(storefrontQuery),
  head: ({ loaderData }) => ({
    meta: [
      { title: "My Market — Premium Bags & Furniture in Kenya" },
      { name: "description", content: "Shop ladies' bags, dining tables and sofas with nationwide delivery and WhatsApp ordering." },
      { property: "og:title", content: "My Market — Premium Bags & Furniture in Kenya" },
      { property: "og:description", content: "Ladies' bags, tables and sofas crafted for Kenyan homes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      ...(loaderData?.content?.hero_image_url?.startsWith("https://") ? [{ property: "og:image", content: loaderData.content.hero_image_url }, { name: "twitter:image", content: loaderData.content.hero_image_url }] : []),
    ],
  }),
  component: Index,
});

function Index() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const c = data.content;
  const inStock = data.products.filter((p) => p.inStock);
  const featured = inStock.filter((p) => p.featured).slice(0, 8);
  const offers = inStock.filter((p) => effectivePrice(p) < p.price).slice(0, 4);
  return (
    <>
      {c?.announcement && (
        <div className="bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground">{c.announcement}</div>
      )}
      <section className="relative isolate overflow-hidden">
        <img src={c?.hero_image_url || hero} alt="Modern interior taking shape" width={1920} height={1088} className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-hero-overlay" />
        <div className="mx-auto max-w-7xl px-4 py-28 sm:px-6 md:py-40">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">{c?.hero_eyebrow ?? "Built for Kenyan homes"}</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight text-primary-foreground sm:text-5xl md:text-6xl">{c?.hero_title ?? "Furnish the space you're building."}</h1>
          <p className="mt-6 max-w-lg text-lg text-primary-foreground/80">{c?.hero_subtitle}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="gold"><Link to="/products">Shop now <ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild size="lg" variant="heroOutline"><Link to="/contact">Order on WhatsApp</Link></Button>
          </div>
        </div>
      </section>

      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
          {[[Truck, "Nationwide delivery", "Nairobi same-week, countrywide in days"], [Hammer, "Locally crafted", "Kenyan hardwoods & artisans"], [ShieldCheck, "Pay on delivery", "M-Pesa & cash accepted"]].map(([Icon, t, d]) => {
            const I = Icon as typeof Truck;
            return (
              <div key={t as string} className="flex items-center gap-4">
                <I className="h-8 w-8 text-accent" />
                <div><p className="font-semibold">{t as string}</p><p className="text-sm text-muted-foreground">{d as string}</p></div>
              </div>
            );
          })}
        </div>
      </section>

      {data.banners.length > 0 && (
        <section className="mx-auto grid max-w-7xl gap-4 px-4 pt-16 sm:px-6 md:grid-cols-2">
          {data.banners.map((b) => (
            <a key={b.id} href={b.link_url || "/products"} className="group relative isolate flex min-h-48 items-end overflow-hidden rounded-lg bg-primary p-8">
              {b.image_url && <img src={b.image_url} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
              <div className="absolute inset-0 -z-10 bg-hero-overlay" />
              <div>
                <p className="font-display text-2xl font-semibold text-primary-foreground">{b.title}</p>
                {b.subtitle && <p className="mt-1 text-primary-foreground/80">{b.subtitle}</p>}
              </div>
            </a>
          ))}
        </section>
      )}

      {(c?.show_categories ?? true) && data.categories.length > 0 && (
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <h2 className="text-3xl font-bold md:text-4xl">Shop by category</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.categories.map((cat) => (
            <Link key={cat.id} to="/products" search={{ category: cat.slug }} className="group relative aspect-[4/5] overflow-hidden rounded-lg bg-muted">
              {cat.imageUrl && <img src={cat.imageUrl} alt={cat.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />}
              <div className="absolute inset-0 bg-hero-overlay opacity-70" />
              <span className="absolute bottom-6 left-6 font-display text-2xl font-semibold text-primary-foreground">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>
      )}

      {(c?.show_offers ?? true) && offers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
          <h2 className="text-3xl font-bold md:text-4xl">{c?.offers_title ?? "Special offers"}</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {offers.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {(c?.show_featured ?? true) && featured.length > 0 && (
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-bold md:text-4xl">Featured pieces</h2>
          <Link to="/products" className="text-sm font-semibold text-accent hover:underline">View all →</Link>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>
      )}
    </>
  );
}
