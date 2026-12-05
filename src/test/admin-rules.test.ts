import { describe, it, expect } from "vitest";
import { productSchema, stockSchema, orderStatuses } from "@/lib/admin-schemas";
import { salesReport } from "@/lib/admin-reporting";
import type { AdminData } from "@/lib/admin.functions";

const product = { name: "Bag", description: "", category_id: null, price: 2500, discount_price: 2000, images: [], stock: 10, low_stock_threshold: 5, featured: true, is_active: true };
describe("Admin shop rules", () => {
  it("accepts prices in KES and requires a lower discounted price", () => {
    expect(productSchema.parse(product).price).toBe(2500);
    expect(productSchema.safeParse({ ...product, discount_price: 2500 }).success).toBe(false);
  });
  it("supports exactly the six requested order statuses", () => {
    expect([...orderStatuses]).toEqual(["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]);
  });
  it("requires whole nonnegative product stock", () => {
    expect(productSchema.safeParse({ ...product, stock: -1 }).success).toBe(false);
    expect(productSchema.safeParse({ ...product, stock: 1.5 }).success).toBe(false);
  });
  it("requires a reason and a nonzero whole stock adjustment", () => {
    expect(stockSchema.safeParse({ id: "11111111-1111-4111-8111-111111111111", change: 0, reason: "" }).success).toBe(false);
    expect(stockSchema.parse({ id: "11111111-1111-4111-8111-111111111111", change: -2, reason: "Damaged" }).change).toBe(-2);
  });
  it("reports real order sales, excludes cancellations and recognizes delivered revenue", () => {
    const orders = ["pending", "delivered", "cancelled"].map((status, i) => ({ id: String(i), order_number: i, customer_name: "Customer", customer_phone: "", customer_location: null, user_id: null, created_at: "2026-11-12T07:00:00Z", updated_at: "2026-11-12T07:00:00Z", status, total: [2500, 5000, 9000][i], order_items: [] })) as AdminData["orders"];
    const report = salesReport(orders, new Date("2026-11-12T07:00:00Z"));
    expect(report.sales).toBe(7500);
    expect(report.revenue).toBe(5000);
    expect(report.months.at(-1)?.sales).toBe(7500);
  });
});