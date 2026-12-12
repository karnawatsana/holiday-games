"use client";

/** Shrinks a photo to a square ~600px JPEG so it uploads fast on mobile data. */
export async function compressPhoto(file: File, size = 600, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file); // applies camera rotation
  const side = Math.min(bmp.width, bmp.height);
  const out = Math.min(size, side);
  const c = document.createElement("canvas");
  c.width = c.height = out;
  c.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out);
  bmp.close?.();
  return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("compress"))), "image/jpeg", quality));
}
