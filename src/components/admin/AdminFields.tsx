import { useRef, useState, type ReactNode } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { uploadImage } from "@/lib/storage";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-2 text-sm font-medium"><span>{label}</span>{children}</label>;
}
export function TextField({ label, value, onChange, type = "text", multiline = false, disabled = false }: { label: string; value: string | number; onChange: (v: string) => void; type?: string; multiline?: boolean; disabled?: boolean }) {
  return <Field label={label}>{multiline ? <Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={4} /> : <Input type={type} step={type === "number" ? "any" : undefined} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />}</Field>;
}
export function Choice({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return <Field label={label}><Select value={value} onValueChange={onChange}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></Field>;
}
export function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <label className="flex items-center justify-between gap-4 py-2 text-sm font-medium"><span>{label}</span><Switch checked={value} onCheckedChange={onChange} aria-label={label} /></label>;
}
export function ImagePicker({ images, onChange, folder, multiple = false }: { images: string[]; onChange: (v: string[]) => void; folder: string; multiple?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const add = (newImages: string[]) => onChange(multiple ? [...images, ...newImages].slice(0, 12) : newImages.slice(0, 1));
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-3">{images.map((image, i) => <div key={image + i} className="relative h-24 w-24 overflow-hidden rounded-md border bg-muted"><img src={image} alt={`Selected image ${i + 1}`} className="h-full w-full object-cover" /><Button type="button" size="icon" variant="secondary" className="absolute right-1 top-1 h-6 w-6" aria-label={`Remove image ${i + 1}`} title="Remove image" onClick={() => onChange(images.filter((_, n) => n !== i))}><X /></Button></div>)}</div>
    <input ref={input} type="file" accept="image/*" multiple={multiple} className="hidden" aria-label="Upload images" onChange={async (e) => {
      const files = Array.from(e.target.files ?? []); if (!files.length) return;
      setBusy(true);
      try { const results: string[] = []; for (const file of files.slice(0, multiple ? Math.max(0, 12 - images.length) : 1)) results.push(await uploadImage(file, folder)); add(results); }
      catch (e) { toast.error(e instanceof Error ? e.message : "Could not upload image"); }
      finally { setBusy(false); if (input.current) input.current.value = ""; }
    }} />
    <Button type="button" variant="outline" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />} Upload {multiple ? "images" : "image"}</Button>
    <div className="flex gap-2"><Input aria-label="Image URL" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} /><Button type="button" variant="secondary" disabled={!url || busy} onClick={() => { if (!url.startsWith("https://")) { toast.error("Use an HTTPS image URL"); return; } add([url]); setUrl(""); }}>Add URL</Button></div>
  </div>;
}
