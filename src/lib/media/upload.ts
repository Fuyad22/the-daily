import { uploadImage } from "./actions";
import { MAX_PHOTO_SIZE, PHOTO_TOO_LARGE } from "./limits";
import { shrinkPhoto } from "./shrink";

/**
 * Uploads a photo that someone picked in a form, after making it light enough for the web.
 * What goes wrong comes back in words, never as a throw.
 */
export async function uploadPhoto(file: File): Promise<{ url: string } | { error: string }> {
  let photo: File;
  try {
    photo = await shrinkPhoto(file);
  } catch {
    return { error: "This file can’t be opened as a photo. Choose a JPEG or PNG." };
  }
  // Only a GIF can still be this large.
  if (photo.size > MAX_PHOTO_SIZE) return { error: PHOTO_TOO_LARGE };

  const formData = new FormData();
  formData.set("file", photo);
  try {
    return await uploadImage(formData);
  } catch {
    return { error: "The photo didn’t upload. Check your connection and try again." };
  }
}
