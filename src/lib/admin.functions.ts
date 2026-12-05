import { createMiddleware, createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { productSchema, categorySchema, bannerSchema, contentSchema, settingsSchema, stockSchema, orderStatuses } from "./admin-schemas";

const requireAdmin = createMiddleware({ type: "function" }).middleware([requireSupabaseAuth]).server(async ({ context, next }) => {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || data !== true) throw new Error("This area is for the store owner. Your account needs administrator access.");
  return next();
});

export const getAdminData = createServerFn({ method: "GET" }).middleware([requireAdmin]).handler(async ({ context }) => {
  const sb = context.supabase;
  const [products, categories, orders, customers, adjustments, content, banners] = await Promise.all([
    sb.from("products").select("*").order("created_at", { ascending: false }),
    sb.from("categories").select("*").order("sort_order"),
    sb.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }),
    sb.from("profiles").select("*").order("created_at", { ascending: false }),
    sb.from("inventory_adjustments").select("*").order("created_at", { ascending: false }).limit(200),
    sb.from("site_content").select("*").eq("id", 1).single(),
    sb.from("banners").select("*").order("sort_order"),
  ]);
  const error = products.error ?? categories.error ?? orders.error ?? customers.error ?? adjustments.error ?? content.error ?? banners.error;
  if (error || !content.data) throw new Error("Could not load the dashboard. Please try again.");
  return { products: products.data ?? [], categories: categories.data ?? [], orders: orders.data ?? [], customers: customers.data ?? [], adjustments: adjustments.data ?? [], content: content.data, banners: banners.data ?? [] };
});

export const saveProduct = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => productSchema.parse(v)).handler(async ({ data, context }) => {
  const { id, ...values } = data;
  // Existing stock changes go through the atomic, audited adjustment function.
  const { stock, ...details } = values;
  const result = id
    ? await context.supabase.from("products").update(details).eq("id", id).select("id").single()
    : await context.supabase.from("products").insert({ ...details, stock }).select("id").single();
  if (result.error) throw new Error("Could not save this product.");
  return result.data;
});
export const saveCategory = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => categorySchema.parse(v)).handler(async ({ data, context }) => {
  const { id, ...values } = data;
  const result = id ? await context.supabase.from("categories").update(values).eq("id", id).select("id").single() : await context.supabase.from("categories").insert(values).select("id").single();
  if (result.error) throw new Error("Could not save category. Make sure its slug is unique.");
  return result.data;
});
export const saveBanner = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => bannerSchema.parse(v)).handler(async ({ data, context }) => {
  const { id, ...values } = data;
  const result = id ? await context.supabase.from("banners").update(values).eq("id", id).select("id").single() : await context.supabase.from("banners").insert(values).select("id").single();
  if (result.error) throw new Error("Could not save banner.");
  return result.data;
});
export const deleteRecord = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => z.object({ table: z.enum(["products", "categories", "banners"]), id: z.string().uuid() }).parse(v)).handler(async ({ data, context }) => {
  const { error, data: deleted } = await context.supabase.from(data.table).delete().eq("id", data.id).select("id");
  if (error || !deleted?.length) throw new Error("Could not delete this item.");
  return { ok: true };
});
export const updateOrder = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => z.object({ id: z.string().uuid(), status: z.enum(orderStatuses) }).parse(v)).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from("orders").update({ status: data.status }).eq("id", data.id).select("id").single();
  if (error) throw new Error("Could not update order status.");
  return { ok: true };
});
export const adjustStock = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => stockSchema.parse(v)).handler(async ({ data, context }) => {
  const { data: stock, error } = await context.supabase.rpc("adjust_stock", { p_product: data.id, p_change: data.change, p_reason: data.reason });
  if (error) throw new Error("Stock adjustment failed. Stock cannot go below zero.");
  return { stock };
});
export const saveContent = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => contentSchema.parse(v)).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from("site_content").update(data).eq("id", 1).select("id").single();
  if (error) throw new Error("Could not save homepage.");
  return { ok: true };
});
export const saveSettings = createServerFn({ method: "POST" }).middleware([requireAdmin]).validator((v: unknown) => settingsSchema.parse(v)).handler(async ({ data, context }) => {
  const { error } = await context.supabase.from("site_content").update(data).eq("id", 1).select("id").single();
  if (error) throw new Error("Could not save shop settings.");
  return { ok: true };
});
export type AdminData = Awaited<ReturnType<typeof getAdminData>>;