import { uploadImage } from "./actions";
import { MAX_PHOTO_SIZE, PHOTO_TOO_LARGE } from "./limits";

/** Uploads a photo that someone picked in a form. What goes wrong comes back in words, never as a throw. */
export async function uploadPhoto(file: File): Promise<{ url: string } | { error: string }> {
  if (file.size > MAX_PHOTO_SIZE) return { error: PHOTO_TOO_LARGE };

  const formData = new FormData();
  formData.set("file", file);
  try {
    return await uploadImage(formData);
  } catch {
    return { error: "The photo didn’t upload. Check your connection and try again." };
  }
}
