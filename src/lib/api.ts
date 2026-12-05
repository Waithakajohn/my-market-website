import { supabase } from "@/integrations/supabase/client";
import type { OrderPayload } from "./types";
export { getAdminData, saveProduct, saveCategory, saveBanner, deleteRecord, updateOrder, adjustStock, saveContent, saveSettings } from "./admin.functions";

/** Places an order. Prices, totals and stock are computed by the database, not the browser. */
export async function createOrder(order: OrderPayload): Promise<{ id: string; order_number: number; total: number }> {
  const { data, error } = await supabase.rpc("place_order", {
    p_name: order.customer.name,
    p_phone: order.customer.phone,
    p_location: order.customer.location ?? "",
    p_items: order.items,
  });
  if (error) throw new Error(error.message);
  return data as { id: string; order_number: number; total: number };
}

export const DEFAULT_WHATSAPP = "254700000000";

export const formatKES = (n: number) => `KES ${Math.round(n).toLocaleString("en-KE")}`;

export function whatsappLink(message: string, number: string = DEFAULT_WHATSAPP) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
