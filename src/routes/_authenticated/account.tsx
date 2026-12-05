import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { supabase } from "@/integrations/supabase/client";
import { formatKES } from "@/lib/api";
import { useAuth, useSignOut } from "@/lib/auth";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({
    meta: [
      { title: "My account — My Market" },
      { name: "description", content: "Your My Market orders and account." },
      { property: "og:title", content: "My account — My Market" },
      { property: "og:description", content: "Your My Market orders and account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Account,
});

function Account() {
  const { session, isAdmin } = useAuth();
  const signOut = useSignOut();
  const uid = session?.user.id;
  const { data, isLoading, error } = useQuery({
    queryKey: ["my-orders", uid],
    enabled: !!uid,
    queryFn: async () => {
      if (!uid) return [];
      const { data, error } = await supabase.from("orders").select("*, order_items(*)").eq("user_id", uid).order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold">My account</h1>
          <p className="mt-1 text-muted-foreground">{session?.user.email}</p>
        </div>
        <div className="flex gap-2">
          {isAdmin && <Button asChild variant="gold"><Link to="/admin">Admin dashboard</Link></Button>}
          <Button variant="outline" onClick={signOut}>Sign out</Button>
        </div>
      </div>
      <h2 className="mt-10 text-2xl font-semibold">Order history</h2>
      {isLoading ? <Loader2 className="mt-6 h-6 w-6 animate-spin text-muted-foreground" /> : error ? (
        <p className="mt-6 text-destructive">Could not load your orders.</p>
      ) : !data?.length ? (
        <p className="mt-6 text-muted-foreground">No orders yet. <Link to="/products" className="text-accent underline">Start shopping</Link></p>
      ) : (
        <ul className="mt-6 space-y-4">
          {data.map((o) => (
            <li key={o.id} className="rounded-lg border border-border bg-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">Order #{o.order_number} · {format(new Date(o.created_at), "d MMM yyyy")}</p>
                <StatusBadge status={o.status} />
              </div>
              <ul className="mt-3 text-sm text-muted-foreground">
                {o.order_items.map((i) => <li key={i.id}>{i.product_name} × {i.quantity}</li>)}
              </ul>
              <p className="mt-3 font-bold">{formatKES(Number(o.total))}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
