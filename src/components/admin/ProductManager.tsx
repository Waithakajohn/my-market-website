import { useState } from "react";
import { Plus, Pencil, Trash2, Search, Package, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveProduct, deleteRecord, formatKES } from "@/lib/api";
import type { AdminData } from "@/lib/admin.functions";
import { productSchema, type ProductInput } from "@/lib/admin-schemas";
import { Choice, Field, ImagePicker, TextField, Toggle } from "./AdminFields";

const emptyProduct: ProductInput = { name: "", description: "", category_id: null, price: 0, discount_price: null, images: [], stock: 0, low_stock_threshold: 5, featured: false, is_active: true };
export function ProductManager({ data, refresh }: { data: AdminData; refresh: () => Promise<void> }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [draft, setDraft] = useState<ProductInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState<AdminData["products"][number] | null>(null);
  const save = useServerFn(saveProduct);
  const del = useServerFn(deleteRecord);
  const rows = data.products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) && (category === "all" || p.category_id === category));
  const patch = (v: Partial<ProductInput>) => setDraft((p) => p ? { ...p, ...v } : p);
  return <>
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div className="flex flex-wrap items-end gap-3"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search products" aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} /></div><div className="w-48"><Choice label="Category" value={category} onChange={setCategory} options={[{ value: "all", label: "All categories" }, ...data.categories.map((c) => ({ value: c.id, label: c.name }))]} /></div></div><Button variant="gold" onClick={() => setDraft({ ...emptyProduct })}><Plus /> Add product</Button></div>
    <div className="admin-table"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Availability</th><th>Actions</th></tr></thead><tbody>{rows.map((p) => <tr key={p.id}><td><div className="flex items-center gap-3">{p.images[0] ? <img src={p.images[0]} alt="" className="h-12 w-12 rounded-md object-cover" /> : <div className="flex h-12 w-12 items-center justify-center rounded-md bg-muted"><Package className="h-5 w-5 text-muted-foreground" /></div>}<div className="max-w-64"><p className="font-semibold">{p.name}</p>{p.featured && <p className="text-xs text-accent">Featured</p>}</div></div></td><td>{data.categories.find((c) => c.id === p.category_id)?.name ?? "Unassigned"}</td><td><p className="font-semibold">{formatKES(p.discount_price ?? p.price)}</p>{p.discount_price !== null && <p className="text-xs text-muted-foreground line-through">{formatKES(p.price)}</p>}</td><td>{p.stock}</td><td><span className={p.is_active ? "text-whatsapp" : "text-muted-foreground"}>{p.is_active ? "Active" : "Hidden"}</span></td><td><div className="flex gap-1"><Button variant="ghost" size="icon" title="Edit product" aria-label={`Edit ${p.name}`} onClick={() => setDraft({ ...p })}><Pencil /></Button><Button variant="ghost" size="icon" title="Delete product" aria-label={`Delete ${p.name}`} className="text-destructive" onClick={() => setRemove(p)}><Trash2 /></Button></div></td></tr>)}</tbody></table>{!rows.length && <p className="p-10 text-center text-muted-foreground">No products found.</p>}</div>
    <Dialog open={!!draft} onOpenChange={(o) => { if (!o && !busy) setDraft(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl"><DialogHeader><DialogTitle>{draft?.id ? "Edit product" : "Add product"}</DialogTitle></DialogHeader>{draft && <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); const parsed = productSchema.safeParse(draft); if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check product details"); return; } setBusy(true); try { await save({ data: parsed.data }); await refresh(); toast.success("Product saved"); setDraft(null); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save product"); } finally { setBusy(false); } }}>
      <TextField label="Product name" value={draft.name} onChange={(name) => patch({ name })} />
      <TextField label="Description" multiline value={draft.description} onChange={(description) => patch({ description })} />
      <Choice label="Category" value={draft.category_id ?? "none"} onChange={(v) => patch({ category_id: v === "none" ? null : v })} options={[{ value: "none", label: "Unassigned" }, ...data.categories.map((c) => ({ value: c.id, label: c.name }))]} />
      <div className="grid gap-4 sm:grid-cols-2"><TextField label="Price (KES)" type="number" value={draft.price} onChange={(v) => patch({ price: Number(v) })} /><TextField label="Discount price (KES)" type="number" value={draft.discount_price ?? ""} onChange={(v) => patch({ discount_price: v === "" ? null : Number(v) })} /><TextField label={draft.id ? "Stock (adjust in Inventory)" : "Opening stock"} type="number" value={draft.stock} disabled={!!draft.id} onChange={(v) => patch({ stock: Number(v) })} /><TextField label="Low-stock threshold" type="number" value={draft.low_stock_threshold} onChange={(v) => patch({ low_stock_threshold: Number(v) })} /></div>
      <Field label="Product images"><ImagePicker images={draft.images} multiple folder="products" onChange={(images) => patch({ images })} /></Field>
      <Toggle label="Available on shop" value={draft.is_active} onChange={(is_active) => patch({ is_active })} /><Toggle label="Featured product" value={draft.featured} onChange={(featured) => patch({ featured })} />
      <div className="flex justify-end gap-2 border-t pt-4"><Button type="button" variant="outline" disabled={busy} onClick={() => setDraft(null)}>Cancel</Button><Button variant="gold" disabled={busy}>{busy && <Loader2 className="animate-spin" />}Save product</Button></div>
    </form>}</DialogContent></Dialog>
    <Dialog open={!!remove} onOpenChange={(o) => { if (!o && !busy) setRemove(null); }}><DialogContent><DialogHeader><DialogTitle>Delete product?</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">{remove?.name} will be removed from the shop. Existing order records will be kept.</p><div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setRemove(null)}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={async () => { if (!remove) return; setBusy(true); try { await del({ data: { table: "products", id: remove.id } }); await refresh(); setRemove(null); toast.success("Product deleted"); } catch (e) { toast.error(e instanceof Error ? e.message : "Delete failed"); } finally { setBusy(false); } }}>Delete product</Button></div></DialogContent></Dialog>
  </>;
}
