import { Package, Users, ShoppingBag, Clock, Wallet, TrendingUp } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { formatKES } from "@/lib/api";
import type { AdminData } from "@/lib/admin.functions";
import { salesReport } from "@/lib/admin-reporting";
import { StatusBadge } from "./StatusBadge";

export function AdminOverview({ data }: { data: AdminData }) {
  const report = salesReport(data.orders);
  const stats = [
    { title: "Total sales", value: formatKES(report.sales), detail: "Excluding cancelled orders", icon: TrendingUp },
    { title: "Revenue", value: formatKES(report.revenue), detail: "Delivered orders", icon: Wallet },
    { title: "Products listed", value: data.products.length, detail: `${data.products.filter((p) => p.is_active).length} active`, icon: Package },
    { title: "Registered customers", value: data.customers.length, detail: "Shop accounts", icon: Users },
    { title: "Total orders", value: data.orders.length, detail: "All time", icon: ShoppingBag },
    { title: "Pending orders", value: data.orders.filter((o) => o.status === "pending").length, detail: "Awaiting confirmation", icon: Clock },
  ];
  const low = data.products.filter((p) => p.stock <= p.low_stock_threshold);
  return <div className="space-y-8">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{stats.map((s) => <article key={s.title} className="rounded-lg border bg-card p-5"><div className="flex items-center justify-between gap-2"><p className="text-sm text-muted-foreground">{s.title}</p><s.icon className="h-5 w-5 text-accent" /></div><p className="mt-3 break-words text-2xl font-bold">{s.value}</p><p className="mt-1 text-xs text-muted-foreground">{s.detail}</p></article>)}</div>
    <div className="grid gap-8 xl:grid-cols-[2fr_1fr]">
      <section className="min-w-0"><h2 className="text-xl font-semibold">Sales performance</h2><p className="mt-1 text-sm text-muted-foreground">Last six months · KES</p><div className="mt-5 h-64 w-full" aria-label="Sales performance chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.months}><XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} /><YAxis width={60} stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v: number) => v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)} /><Tooltip formatter={(v: number) => formatKES(v)} contentStyle={{ background: "var(--card)", borderColor: "var(--border)", borderRadius: 8 }} cursor={{ fill: "var(--muted)" }} /><Bar dataKey="sales" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={44} /></BarChart></ResponsiveContainer></div></section>
      <section><h2 className="text-xl font-semibold">Best-selling products</h2>{!report.best.length ? <p className="py-8 text-sm text-muted-foreground">No product sales yet.</p> : <ul className="mt-4 divide-y">{report.best.map((p, i) => <li key={p.name} className="flex items-start gap-3 py-4"><span className="text-sm text-accent">0{i + 1}</span><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{p.name}</p><p className="mt-1 text-xs text-muted-foreground">{p.quantity} sold</p></div><span className="text-xs font-semibold">{formatKES(p.total)}</span></li>)}</ul>}</section>
    </div>
    {low.length > 0 && <div className="border-l-4 border-accent bg-accent/10 px-4 py-3 text-sm"><span className="font-semibold">Inventory attention</span><p className="mt-1 text-muted-foreground">{low.filter((p) => p.stock === 0).length} out of stock · {low.filter((p) => p.stock > 0).length} low-stock products</p></div>}
    <section><h2 className="text-xl font-semibold">Recent orders</h2><div className="admin-table mt-4"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th>Total</th></tr></thead><tbody>{data.orders.slice(0, 6).map((o) => <tr key={o.id}><td className="font-semibold">#{o.order_number}</td><td>{o.customer_name}</td><td>{new Date(o.created_at).toLocaleDateString("en-KE")}</td><td><StatusBadge status={o.status} /></td><td>{formatKES(Number(o.total))}</td></tr>)}</tbody></table>{!data.orders.length && <p className="p-8 text-center text-sm text-muted-foreground">No orders yet.</p>}</div></section>
  </div>;
}
