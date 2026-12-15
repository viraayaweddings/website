/**
 * Shrinking a photograph in the browser before it is uploaded.
 *
 * The media library stores what it is sent, byte for byte, and a phone or
 * WhatsApp export is routinely 1-2MB at 2000px and up -- several times what a
 * gallery slide needs. Resizing here, before the upload, keeps the stored file
 * (and every page that shows it) small, and keeps large originals under the
 * upload limit instead of being refused.
 *
 * WebP where the browser can encode it, JPEG where it cannot (older Safari
 * quietly hands back a PNG when asked for WebP, which would be larger, not
 * smaller). The original is kept whenever it is already the smaller file.
 */

/**
 * Longest side, in pixels. The gallery slide is about 928x522, so a high-density
 * (2x) screen draws it from 1856x1044 pixels; 2200 covers that for wide
 * panoramas too. At 1600 the photos were stretched and looked soft.
 */
export const MAX_EDGE = 2200;
/**
 * Tried in order until the photo fits TARGET_BYTES. Nearly all fit at the first;
 * only very detailed ones (foliage, stonework) step down. The last is kept
 * whatever it weighs, since the server accepts up to MAX_UPLOAD_BYTES.
 */
const QUALITIES = [0.88, 0.82, 0.76, 0.7];
/** The most a gallery photo should weigh on a page. */
export const TARGET_BYTES = 950 * 1024;

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function baseName(name: string): string {
  const slash = name.lastIndexOf("/");
  const file = slash >= 0 ? name.slice(slash + 1) : name;
  const dot = file.lastIndexOf(".");
  return (dot > 0 ? file.slice(0, dot) : file) || "image";
}

export async function compressImage(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    // Not something the browser can decode; let the server judge it as sent.
    return file;
  }

  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    bitmap.close();
    return file;
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  let type = "image/webp";
  let blob: Blob | null = null;
  for (const quality of QUALITIES) {
    blob = await toBlob(canvas, type, quality);
    if (type === "image/webp" && blob?.type !== type) {
      type = "image/jpeg";
      blob = await toBlob(canvas, type, quality);
    }
    if (blob && blob.size <= TARGET_BYTES) break;
  }
  const extension = type === "image/webp" ? "webp" : "jpg";
  if (!blob || blob.size >= file.size) return file;

  return new File([blob], `${baseName(file.name)}.${extension}`, { type: blob.type });
}
