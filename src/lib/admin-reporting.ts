import type { AdminData } from "./admin.functions";

export function salesReport(orders: AdminData["orders"], now = new Date()) {
  const valid = orders.filter((o) => o.status !== "cancelled");
  const sales = valid.reduce((sum, o) => sum + Number(o.total), 0);
  const revenue = valid.filter((o) => o.status === "delivered").reduce((sum, o) => sum + Number(o.total), 0);
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const total = valid.filter((o) => { const d = new Date(o.created_at); return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth(); }).reduce((sum, o) => sum + Number(o.total), 0);
    return { month: date.toLocaleString("en-KE", { month: "short" }), sales: total };
  });
  const items = new Map<string, { name: string; quantity: number; total: number }>();
  for (const order of valid) for (const item of order.order_items) {
    const key = item.product_id ?? item.product_name;
    const row = items.get(key) ?? { name: item.product_name, quantity: 0, total: 0 };
    row.quantity += item.quantity;
    row.total += Number(item.unit_price) * item.quantity;
    items.set(key, row);
  }
  return { sales, revenue, months, best: [...items.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5) };
}