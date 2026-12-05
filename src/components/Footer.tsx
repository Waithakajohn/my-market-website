import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { storefrontQuery } from "@/lib/products-query";

export function Footer() {
  const { data } = useQuery(storefrontQuery);
  const name = data?.content?.store_name ?? "My Market";
  return (
    <footer className="mt-24 bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3">
        <div>
          <p className="font-display text-2xl font-bold">{name}</p>
          <p className="mt-3 max-w-xs text-sm text-primary-foreground/70">Premium ladies' bags and handcrafted furniture, delivered across Kenya.</p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-accent">Shop</p>
          <ul className="space-y-2 text-primary-foreground/70">
            <li><Link to="/products" search={{ category: "bags" }}>Ladies' Bags</Link></li>
            <li><Link to="/products" search={{ category: "tables" }}>Tables</Link></li>
            <li><Link to="/products" search={{ category: "sofas" }}>Sofas</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-semibold text-accent">Visit</p>
          <p className="text-primary-foreground/70">{data?.content?.location ?? "Nairobi, Kenya"}</p>
          {data?.content?.contact_email && <p className="mt-2 text-primary-foreground/70">{data.content.contact_email}</p>}
        </div>
      </div>
      <p className="border-t border-primary-foreground/10 py-5 text-center text-xs text-primary-foreground/50">© {new Date().getFullYear()} {name}. All rights reserved.</p>
    </footer>
  );
}
