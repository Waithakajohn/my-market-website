import { cn } from "@/lib/utils";

export const ORDER_STATUSES = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const styles: Record<OrderStatus, string> = {
  pending: "bg-accent/20 text-accent-foreground",
  confirmed: "bg-secondary text-secondary-foreground",
  processing: "bg-chart-2/20 text-foreground",
  shipped: "bg-chart-3/20 text-foreground",
  delivered: "bg-whatsapp/20 text-foreground",
  cancelled: "bg-destructive/15 text-destructive",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize", styles[status])}>{status}</span>;
}
