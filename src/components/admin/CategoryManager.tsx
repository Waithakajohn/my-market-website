import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Pencil, Trash2, Image } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveCategory, deleteRecord } from "@/lib/api";
import type { AdminData } from "@/lib/admin.functions";
import { categorySchema } from "@/lib/admin-schemas";
import type { z } from "zod";
import { Field, ImagePicker, TextField } from "./AdminFields";

type Draft = z.infer<typeof categorySchema>;
export function CategoryManager({ data, refresh }: { data: AdminData; refresh: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [remove, setRemove] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const save = useServerFn(saveCategory); const del = useServerFn(deleteRecord);
  const patch = (v: Partial<Draft>) => setDraft((d) => d ? { ...d, ...v } : d);
  return <><div className="mb-6 flex justify-end"><Button variant="gold" onClick={() => setDraft({ name: "", slug: "", image_url: null, sort_order: data.categories.length })}><Plus /> Add category</Button></div><div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.categories.map((c) => <article key={c.id} className="overflow-hidden rounded-lg border bg-card">{c.image_url ? <img src={c.image_url} alt={c.name} className="aspect-[3/2] w-full object-cover" /> : <div className="flex aspect-[3/2] items-center justify-center bg-muted"><Image className="h-10 w-10 text-muted-foreground" /></div>}<div className="p-4"><div className="flex items-center justify-between gap-2"><h2 className="text-lg font-semibold">{c.name}</h2><div className="flex"><Button variant="ghost" size="icon" title="Edit category" aria-label={`Edit ${c.name}`} onClick={() => setDraft({ ...c })}><Pencil /></Button><Button variant="ghost" size="icon" className="text-destructive" title="Delete category" aria-label={`Delete ${c.name}`} onClick={() => setRemove(c)}><Trash2 /></Button></div></div><p className="text-sm text-muted-foreground">{data.products.filter((p) => p.category_id === c.id).length} products · /{c.slug}</p></div></article>)}</div>{!data.categories.length && <p className="py-10 text-center text-muted-foreground">No categories yet.</p>}
    <Dialog open={!!draft} onOpenChange={(o) => { if (!o && !busy) setDraft(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{draft?.id ? "Edit category" : "Add category"}</DialogTitle></DialogHeader>{draft && <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const p = categorySchema.safeParse(draft); if (!p.success) { toast.error(p.error.issues[0]?.message ?? "Check category details"); return; } setBusy(true); try { await save({ data: p.data }); await refresh(); setDraft(null); toast.success("Category saved"); } catch (e) { toast.error(e instanceof Error ? e.message : "Save failed"); } finally { setBusy(false); } }}><TextField label="Category name" value={draft.name} onChange={(name) => patch({ name, ...(!draft.id ? { slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") } : {}) })} /><TextField label="Slug" value={draft.slug} onChange={(slug) => patch({ slug })} /><TextField label="Display order" type="number" value={draft.sort_order} onChange={(v) => patch({ sort_order: Number(v) })} /><Field label="Category image"><ImagePicker images={draft.image_url ? [draft.image_url] : []} onChange={(v) => patch({ image_url: v[0] ?? null })} folder="categories" /></Field><div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setDraft(null)}>Cancel</Button><Button variant="gold" disabled={busy}>Save category</Button></div></form>}</DialogContent></Dialog>
    <Dialog open={!!remove} onOpenChange={(o) => { if (!o && !busy) setRemove(null); }}><DialogContent><DialogHeader><DialogTitle>Delete category?</DialogTitle></DialogHeader><p className="text-sm text-muted-foreground">{remove?.name} will be removed. Its products will remain in the shop as unassigned.</p><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setRemove(null)} disabled={busy}>Cancel</Button><Button variant="destructive" disabled={busy} onClick={async () => { if (!remove?.id) return; setBusy(true); try { await del({ data: { table: "categories", id: remove.id } }); await refresh(); setRemove(null); toast.success("Category deleted"); } catch (e) { toast.error(e instanceof Error ? e.message : "Delete failed"); } finally { setBusy(false); } }}>Delete category</Button></div></DialogContent></Dialog>
  </>;
}
