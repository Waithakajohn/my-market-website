import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { toCategory, toProduct } from "./mappers";
import type { Banner, SiteContent } from "./types";

/** Public storefront data (active products, categories, homepage content). Read-only, anon RLS. */
export const getStorefront = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const sb = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const [cats, prods, content, banners] = await Promise.all([
    sb.from("categories").select("*").order("sort_order"),
    sb.from("products").select("*").eq("is_active", true).order("created_at", { ascending: false }),
    sb.from("site_content").select("*").eq("id", 1).maybeSingle(),
    sb.from("banners").select("*").eq("is_active", true).order("sort_order"),
  ]);
  const err = cats.error ?? prods.error ?? content.error ?? banners.error;
  if (err) {
    console.error("storefront load failed", err);
    throw new Error("Could not load the store right now.");
  }
  const categories = (cats.data ?? []).map(toCategory);
  return {
    categories,
    products: (prods.data ?? []).map((p) => toProduct(p, categories)),
    content: content.data as SiteContent | null,
    banners: (banners.data ?? []) as Banner[],
  };
});
