import { z } from "zod";

export const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
const imageUrl = z.string().url("Choose an image or enter a valid image URL").refine((s) => s.startsWith("https://"), "Images must use HTTPS");
export const productSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(1, "Product name is required").max(200),
  description: z.string().trim().max(10000),
  category_id: z.string().uuid().nullable(),
  price: z.number().finite().nonnegative(),
  discount_price: z.number().finite().nonnegative().nullable(),
  images: z.array(imageUrl).max(12),
  stock: z.number().int().nonnegative(),
  low_stock_threshold: z.number().int().nonnegative(),
  featured: z.boolean(),
  is_active: z.boolean(),
}).refine((p) => p.discount_price === null || p.discount_price < p.price, { message: "Discount price must be below the regular price", path: ["discount_price"] });
export const categorySchema = z.object({
  id: z.string().uuid().optional(), name: z.string().trim().min(1).max(100),
  slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens"),
  image_url: imageUrl.nullable(), sort_order: z.number().int(),
});
export const bannerSchema = z.object({
  id: z.string().uuid().optional(), title: z.string().trim().min(1).max(200),
  subtitle: z.string().trim().max(500).nullable(), image_url: imageUrl.nullable(),
  link_url: z.string().refine((s) => /^\/(?!\/)/.test(s) || /^https:\/\//.test(s), "Use a shop path or HTTPS link").nullable(),
  is_active: z.boolean(), sort_order: z.number().int(),
});
export const contentSchema = z.object({
  hero_eyebrow: z.string().trim().max(100), hero_title: z.string().trim().min(1).max(200),
  hero_subtitle: z.string().trim().max(1000), hero_image_url: imageUrl.nullable(),
  announcement: z.string().trim().max(500).nullable(), offers_title: z.string().trim().min(1).max(200),
  show_categories: z.boolean(), show_featured: z.boolean(), show_offers: z.boolean(),
});
export const settingsSchema = z.object({
  store_name: z.string().trim().min(1).max(100),
  whatsapp_number: z.string().trim().regex(/^\d{10,15}$/, "Use your country code and number, digits only"),
  contact_phone: z.string().trim().max(30).nullable(),
  contact_email: z.union([z.string().email(), z.literal("")]).nullable(),
  location: z.string().trim().max(200),
});
export const stockSchema = z.object({ id: z.string().uuid(), change: z.number().int().refine((v) => v !== 0, "Enter a non-zero adjustment"), reason: z.string().trim().min(1, "A reason is required").max(500) });
export type ProductInput = z.infer<typeof productSchema>;