import { api, m } from "@/lib/convex";

/** Crop a picture to a centred square JPEG and upload it to Convex storage; returns the storage id. */
export async function uploadSquareImage(src: string, size = 640): Promise<string> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.getContext("2d")!.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
  const blob: Blob = await new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("Couldn't read that picture"))), "image/jpeg", 0.82));
  const url = await m(api.people.generateUploadUrl, {});
  const res = await fetch(url as string, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
  if (!res.ok) throw new Error("The upload failed. Try again.");
  return (await res.json()).storageId as string;
}

/** Let the person pick an image file; resolves to an object URL to preview, or null. */
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
