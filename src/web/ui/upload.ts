import { api, m } from "@/lib/convex";

/** Crop a picture to a centred square, on a canvas. */
async function square(src: string, size: number) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  return canvas;
}

/** A picked photo, cropped, as text: a form's draft keeps it from page to page. */
export async function squarePreview(file: File, size = 640): Promise<string> {
  const src = URL.createObjectURL(file);
  try { return (await square(src, size)).toDataURL("image/jpeg", 0.82); } finally { URL.revokeObjectURL(src); }
}

/** Crop a picture to a centred square JPEG and upload it to Convex storage; returns the storage id. */
export async function uploadSquareImage(src: string, size = 640): Promise<string> {
  const canvas = await square(src, size);
  const blob: Blob = await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("Couldn't read that picture"))), "image/jpeg", 0.82));
  const url = await m(api.people.generateUploadUrl, {});
  const res = await fetch(url as string, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
  if (!res.ok) throw new Error("The upload failed. Try again.");
  return (await res.json()).storageId as string;
}

/** Let the person pick an image file; resolves to an object URL to preview, or null. */
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
