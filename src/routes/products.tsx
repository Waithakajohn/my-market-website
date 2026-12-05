import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { ProductCard } from "@/components/ProductCard";
import { Input } from "@/components/ui/input";
import { storefrontQuery } from "@/lib/products-query";

type S = { category?: string; q?: string };
function clean(category?: unknown, q?: unknown): S {
  const out: S = {};
  if (typeof category === "string" && /^[a-z0-9-]+$/.test(category)) out.category = category;
  if (typeof q === "string" && q) out.q = q;
  return out;
}

export const Route = createFileRoute("/products")({
  validateSearch: (s: Record<string, unknown>): S => clean(s["category"], s["q"]),
  head: () => ({
    meta: [
      { title: "Shop Products — My Market" },
      { name: "description", content: "Browse ladies' bags, tables and sofas with prices in KES." },
      { property: "og:title", content: "Shop Products — My Market" },
      { property: "og:description", content: "Ladies' bags, tables and sofas priced in KES." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(storefrontQuery),
  component: Products,
});

function Products() {
  const { data } = useSuspenseQuery(storefrontQuery);
  const { category, q } = Route.useSearch();
  const navigate = useNavigate({ from: "/products" });
  const term = (q ?? "").toLowerCase();
  const list = data.products.filter((p) => (!category || p.category === category) && (!term || p.name.toLowerCase().includes(term) || p.description.toLowerCase().includes(term)));
  const cats = [{ slug: undefined as string | undefined, name: "All" }, ...data.categories];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold">Our collection</h1>
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {cats.map((c) => (
            <button key={c.name} onClick={() => navigate({ search: (p) => clean(c.slug, p.q) })}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${category === c.slug ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"}`}>
              {c.name}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search products…" defaultValue={q} onChange={(e) => navigate({ search: (p) => clean(p.category, e.target.value), replace: true })} />
        </div>
      </div>
      <p className="mt-6 text-sm text-muted-foreground">{list.length} product{list.length !== 1 && "s"}</p>
      {list.length ? (
        <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : (
        <p className="py-24 text-center text-muted-foreground">No products match your search.</p>
      )}
    </div>
  );
}
