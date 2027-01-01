import { PHOTO_TYPES } from "./limits";

/**
 * Sharp across the widest page, also on a 2x screen. A square podcast cover stays just
 * above the 1400 pixels a side that podcast apps ask for.
 */
const MAX_PIXELS = 2_000_000;
const QUALITY = 0.8;

/** A photo this light is left alone: saving a JPEG again always costs some sharpness. */
const LIGHT = 400 * 1024;

/**
 * Makes a photo light enough for the web, in the browser, before it uploads: 5 MB from a
 * phone becomes a few hundred KB. Drawing it again also leaves out what the phone wrote
 * into the file, such as the place where the photo was taken.
 *
 * Throws when the browser can't open the file.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();

    // A moving GIF would come to a stop.
    if (file.type === "image/gif") return file;
    const isReady = PHOTO_TYPES.includes(file.type) && file.size <= LIGHT;
    if (isReady && !(await hasCameraNotes(file))) return file;

    const { naturalWidth: width, naturalHeight: height } = image;
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can’t draw the photo.");
    // JPEG has no see-through parts: they would turn black.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    // Charts and screenshots stay PNG, which keeps letters sharp, as long as that is light.
    const png = file.type === "image/png" ? await save(canvas, "image/png") : null;
    const small = png && png.size <= LIGHT ? png : await save(canvas, "image/jpeg");
    return new File([small], file.name, { type: small.type });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Whether the file still tells where, when and with what it was taken. */
async function hasCameraNotes(file: File): Promise<boolean> {
  return /exif/i.test(await file.text());
}

function save(canvas: HTMLCanvasElement, type: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("The photo couldn’t be saved."))),
      type,
      QUALITY
    );
  });
}
