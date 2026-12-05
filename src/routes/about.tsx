import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — My Market" },
      { name: "description", content: "My Market is a Kenyan retailer of premium bags and furniture." },
      { property: "og:title", content: "About Us — My Market" },
      { property: "og:description", content: "A Kenyan retailer of premium bags and furniture." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=900&h=700&fit=crop" },
      { name: "twitter:image", content: "https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=900&h=700&fit=crop" },
    ],
  }),
  component: About,
});

function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">About My Market</p>
      <h1 className="mt-3 text-4xl font-bold md:text-5xl">Quality you can live with, from Nairobi.</h1>
      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <img src="https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?w=900&h=700&fit=crop" alt="Living room" loading="lazy" className="rounded-lg object-cover" />
        <div className="space-y-4 text-muted-foreground">
          <p>My Market brings together elegant ladies' bags and solidly built furniture for homes and offices across Kenya.</p>
          <p>We work with local artisans and trusted suppliers, using Kenyan hardwoods and quality leathers — so every piece looks premium and lasts for years.</p>
          <div className="grid grid-cols-3 gap-4 pt-6">
            {[["5k+", "Happy customers"], ["47", "Counties served"], ["100%", "Quality checked"]].map(([n, l]) => (
              <div key={l}><p className="font-display text-3xl font-bold text-foreground">{n}</p><p className="text-xs">{l}</p></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
