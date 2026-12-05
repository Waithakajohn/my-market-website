import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, Suspense } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { LayoutDashboard, Package, Tags, ShoppingBag, Users, Boxes, Image, Settings, LogOut, Menu, X, ArrowUpRight, Loader2, RefreshCw } from "lucide-react";
import { useAuth, useSignOut } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { adminQuery } from "@/lib/admin-query";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { ProductManager } from "@/components/admin/ProductManager";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { OrderManager, CustomerManager } from "@/components/admin/OrderManager";
import { InventoryManager } from "@/components/admin/InventoryManager";
import { HomepageManager, SettingsManager } from "@/components/admin/HomepageManager";

export const Route = createFileRoute("/_authenticated/admin")({
  validateSearch: (s: Record<string, unknown>): { view?: string | undefined } => ({ view: typeof s["view"] === "string" && sections.some((v) => v.id === s["view"]) ? s["view"] : undefined }),
  head: () => ({ meta: [{ title: "Store administration — My Market" }, { name: "description", content: "Manage My Market products, orders, inventory and storefront content." }, { property: "og:title", content: "Store administration — My Market" }, { property: "og:description", content: "My Market store owner dashboard." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] }),
  component: Admin,
  errorComponent: ({ error, reset }) => <div className="mx-auto max-w-lg px-6 py-20"><h1 className="text-2xl font-bold">Dashboard unavailable</h1><p className="mt-3 text-muted-foreground">{error instanceof Error ? error.message : "Please try again."}</p><div className="mt-6 flex gap-3"><Button onClick={reset}><RefreshCw /> Try again</Button><Button asChild variant="outline"><Link to="/">Back to shop</Link></Button></div></div>,
});

const sections = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "customers", label: "Customers", icon: Users },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "homepage", label: "Homepage", icon: Image },
  { id: "settings", label: "Settings", icon: Settings },
];

function Admin() {
  const { isAdmin, ready, session } = useAuth();
  const signOut = useSignOut();
  const { view = "overview" } = Route.useSearch();
  const [mobile, setMobile] = useState(false);
  if (!ready) return <Loading />;
  if (!isAdmin) return <div className="mx-auto max-w-lg px-6 py-24"><h1 className="text-3xl font-bold">Owner access required</h1><p className="mt-3 text-muted-foreground">This account does not have permission to manage the shop.</p><div className="mt-6 flex gap-3"><Button asChild><Link to="/">Back to shop</Link></Button><Button variant="outline" onClick={signOut}>Sign out</Button></div></div>;
  return <div className="admin-shell min-h-dvh bg-background">
    {mobile && <div className="fixed inset-0 z-30 bg-primary/60 lg:hidden" onClick={() => setMobile(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-primary-foreground/15 bg-primary text-primary-foreground transition-transform lg:translate-x-0 ${mobile ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex h-24 items-center justify-between px-6"><Link to="/admin" search={{ view: "overview" }} className="font-display text-2xl font-bold">my<span className="text-accent"> market</span><span className="mt-1 block font-sans text-[10px] font-medium uppercase tracking-widest text-primary-foreground/50">Store administration</span></Link><Button size="icon" variant="ghost" className="lg:hidden" aria-label="Close navigation" onClick={() => setMobile(false)}><X /></Button></div>
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Admin navigation">{sections.map((s) => <Button key={s.id} asChild variant="ghost" className={`h-11 w-full justify-start px-3 ${view === s.id ? "bg-accent text-accent-foreground" : "text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"}`}><Link to="/admin" search={{ view: s.id }} onClick={() => setMobile(false)}><s.icon />{s.label}</Link></Button>)}</nav>
      <div className="space-y-3 border-t border-primary-foreground/15 p-4"><p className="truncate px-2 text-xs text-primary-foreground/60">{session?.user.email}</p><Button variant="ghost" className="w-full justify-start text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={signOut}><LogOut /> Sign out</Button></div>
    </aside>
    <div className="lg:ml-60"><header className="flex h-20 items-center justify-between gap-3 border-b bg-card px-4 sm:px-8"><div className="flex items-center gap-3"><Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={() => setMobile(true)}><Menu /></Button><div><p className="text-xs uppercase tracking-widest text-muted-foreground">My Market</p><h1 className="mt-1 font-sans text-xl font-semibold">{sections.find((s) => s.id === view)?.label}</h1></div></div><Button asChild variant="outline" size="sm"><Link to="/">View shop <ArrowUpRight /></Link></Button></header>
      <main className="mx-auto max-w-screen-2xl p-4 sm:p-8"><Suspense fallback={<Loading />}><DashboardBody view={view} /></Suspense></main>
    </div>
  </div>;
}

function Loading() { return <div className="flex min-h-64 items-center justify-center" role="status" aria-label="Loading dashboard"><Loader2 className="h-6 w-6 animate-spin text-accent" /></div>; }
function DashboardBody({ view }: { view: string }) {
  const { data } = useSuspenseQuery(adminQuery);
  const qc = useQueryClient();
  const refresh = async () => { await Promise.all([qc.invalidateQueries({ queryKey: ["admin-data"] }), qc.invalidateQueries({ queryKey: ["storefront"] }), qc.invalidateQueries({ queryKey: ["my-orders"] })]); };
  switch (view) {
    case "products": return <ProductManager data={data} refresh={refresh} />;
    case "categories": return <CategoryManager data={data} refresh={refresh} />;
    case "orders": return <OrderManager data={data} refresh={refresh} />;
    case "customers": return <CustomerManager data={data} />;
    case "inventory": return <InventoryManager data={data} refresh={refresh} />;
    case "homepage": return <HomepageManager data={data} refresh={refresh} />;
    case "settings": return <SettingsManager data={data} refresh={refresh} />;
    default: return <AdminOverview data={data} />;
  }
}
