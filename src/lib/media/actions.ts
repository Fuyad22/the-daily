"use server";

import { put } from "@vercel/blob";
import { requireRole, STAFF_ROLES } from "@/lib/auth/dal";
import { isBlobConfigured } from "@/lib/blob";
import { MAX_PHOTO_SIZE, PHOTO_TOO_LARGE } from "./limits";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export async function uploadImage(
  formData: FormData
): Promise<{ url: string } | { error: string }> {
  await requireRole(STAFF_ROLES);

  if (!isBlobConfigured()) {
    return { error: "Image upload isn't configured. Paste an image URL instead." };
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "No file provided." };
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { error: "Only JPEG, PNG, WebP, or GIF images are allowed." };
  }
  if (file.size > MAX_PHOTO_SIZE) return { error: PHOTO_TOO_LARGE };

  const blob = await put(`articles/${crypto.randomUUID()}-${file.name}`, file, {
    access: "public",
  });

  return { url: blob.url };
}
