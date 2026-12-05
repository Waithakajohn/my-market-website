import { supabase } from "@/integrations/supabase/client";

const BUCKET = "store-images";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

/** Uploads an image (admin only) and returns a long-lived URL to store on the record. */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} is not an image`);
  if (file.size > 10 * 1024 * 1024) throw new Error(`${file.name} is larger than 10MB`);
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (up.error) throw new Error(up.error.message);
  const signed = await supabase.storage.from(BUCKET).createSignedUrl(path, TEN_YEARS);
  if (signed.error || !signed.data) throw new Error(signed.error?.message ?? "Upload failed");
  return signed.data.signedUrl;
}
