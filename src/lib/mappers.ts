import type { Category, Product } from "./types";

type CatRow = { id: string; name: string; slug: string; image_url: string | null; sort_order: number };
type ProdRow = {
  id: string; name: string; description: string; category_id: string | null; price: number | string;
  discount_price: number | string | null; images: string[]; stock: number; low_stock_threshold: number;
  is_active: boolean; featured: boolean;
};

const FALLBACK_IMG = "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&h=800&fit=crop&q=80";

export const toCategory = (c: CatRow): Category => ({ id: c.id, name: c.name, slug: c.slug, imageUrl: c.image_url, sortOrder: c.sort_order });

export function toProduct(p: ProdRow, cats: Category[]): Product {
  const cat = cats.find((c) => c.id === p.category_id);
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    categoryId: p.category_id,
    category: cat?.slug ?? "",
    categoryName: cat?.name ?? "Uncategorised",
    price: Number(p.price),
    discountPrice: p.discount_price == null ? null : Number(p.discount_price),
    images: p.images,
    image: p.images[0] ?? FALLBACK_IMG,
    stock: p.stock,
    lowStockThreshold: p.low_stock_threshold,
    inStock: p.is_active && p.stock > 0,
    featured: p.featured,
    isActive: p.is_active,
  };
}
