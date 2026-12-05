import type { CartItem, Product } from "./types";

/** The price a shopper pays: the sale price when one is set and lower than the regular price. */
export function effectivePrice(p: Pick<Product, "price" | "discountPrice">): number {
  return p.discountPrice != null && p.discountPrice < p.price ? p.discountPrice : p.price;
}

export function cartTotal(items: CartItem[]): number {
  return items.reduce((s, i) => s + effectivePrice(i.product) * i.quantity, 0);
}

export type StockLevel = "out" | "low" | "ok";
export function stockLevel(p: Pick<Product, "stock" | "lowStockThreshold">): StockLevel {
  if (p.stock <= 0) return "out";
  if (p.stock <= p.lowStockThreshold) return "low";
  return "ok";
}
