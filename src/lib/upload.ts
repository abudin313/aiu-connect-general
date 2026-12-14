import { supabase } from "@/integrations/supabase/client";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const MAX_SIZE = 50 * 1024 * 1024; // 50 MB

export async function uploadToBucket(file: File, userId: string, prefix = "misc"): Promise<string> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error("File type not allowed. Please upload an image or video.");
  }
  if (file.size > MAX_SIZE) {
    throw new Error("File is too large (max 50 MB).");
  }
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
  const path = `${userId}/${prefix}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("uploads").upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw error;
  const { data } = supabase.storage.from("uploads").getPublicUrl(path);
  return data.publicUrl;
}
