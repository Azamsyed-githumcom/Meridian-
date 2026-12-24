import { requireSupabase } from "@/lib/supabase.js";
import { ApiError, toApiError } from "@/services/errors.js";
import { s } from "@/services/mappers.js";

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function safeFileName(name: string) {
  return s(name).replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "file";
}

export function validateImageFile(file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new ApiError("Only JPG, PNG, WEBP or GIF images are allowed.", 422, {
      images: ["Upload a JPG, PNG, WEBP or GIF image."],
    });
  }
  if (file.size > MAX_IMAGE_SIZE) {
    throw new ApiError("Images must be 10 MB or smaller.", 422, {
      images: ["The selected image is larger than 10 MB."],
    });
  }
}

export async function uploadProductImage(file: File, productId: string): Promise<{ storagePath: string; url: string | null }> {
  validateImageFile(file);
  const client = requireSupabase();
  const path = `${productId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
  const { error } = await client.storage.from("product-images").upload(path, file, {
    cacheControl: "31536000",
    upsert: false,
    contentType: file.type,
  });
  if (error) throw toApiError(error, "Image upload failed.");
  const { data } = await client.storage.from("product-images").createSignedUrl(path, 60 * 60 * 24 * 30);
  return { storagePath: path, url: data?.signedUrl ?? null };
}

export async function uploadProductImages(files: File[], productId: string) {
  const out: { storagePath: string; url: string | null }[] = [];
  for (const file of files) {
    out.push(await uploadProductImage(file, productId));
  }
  return out;
}

export async function uploadInquiryAttachment(file: File, inquiryId: string): Promise<{ storagePath: string; url: string | null }> {
  if (file.size > 10 * 1024 * 1024) {
    throw new ApiError("Attachments must be 10 MB or smaller.", 422, { attachment: ["Attachment is larger than 10 MB."] });
  }
  const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
  if (!allowed.includes(file.type)) {
    throw new ApiError("Unsupported attachment type.", 422, { attachment: ["Upload a PDF, image or Word document."] });
  }
  const client = requireSupabase();
  const path = `${inquiryId}/${crypto.randomUUID()}-${safeFileName(file.name)}`;
  const { error } = await client.storage.from("inquiry-attachments").upload(path, file, { upsert: false, contentType: file.type });
  if (error) throw toApiError(error, "Attachment upload failed.");
  const { data } = await client.storage.from("inquiry-attachments").createSignedUrl(path, 60 * 60 * 24 * 30);
  return { storagePath: path, url: data?.signedUrl ?? null };
}
