import { Link } from "@tanstack/react-router";
import { Menu, ShoppingBag, User, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { useQuery } from "@tanstack/react-query";
import { storefrontQuery } from "@/lib/products-query";

const links = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function Navbar() {
  const { count } = useCart();
  const { data } = useQuery(storefrontQuery);
  const { session, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-primary font-display text-lg font-bold text-accent">M</span>
          <span className="font-display text-xl font-bold">{data?.content?.store_name ?? "My Market"}</span>
        </Link>
        <ul className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <li key={l.to}>
              <Link to={l.to} activeOptions={{ exact: l.to === "/" }} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground" activeProps={{ className: "text-foreground" }}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          {isAdmin && <Link to="/admin" className="hidden rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground sm:inline-block">Admin</Link>}
          <Link to={session ? "/account" : "/auth"} aria-label={session ? "My account" : "Sign in"} className="flex h-10 items-center gap-2 rounded-md px-2 text-sm font-medium hover:bg-muted">
            <User className="h-5 w-5" /><span className="hidden lg:inline">{session ? "Account" : "Sign in"}</span>
          </Link>
          <Link to="/cart" aria-label="Cart" className="relative grid h-10 w-10 place-items-center rounded-md hover:bg-muted">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground">{count}</span>
            )}
          </Link>
          <button className="grid h-10 w-10 place-items-center rounded-md hover:bg-muted md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <ul className="border-t border-border px-4 py-3 md:hidden">
          {links.map((l) => (
            <li key={l.to}>
              <Link to={l.to} onClick={() => setOpen(false)} className="block py-2 font-medium">{l.label}</Link>
            </li>
          ))}
          {isAdmin && (
            <li>
              <Link to="/admin" onClick={() => setOpen(false)} className="block border-t border-border py-2 font-semibold text-primary">Admin</Link>
            </li>
          )}
        </ul>
      )}
    </header>
  );
}
