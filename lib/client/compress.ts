"use client";

/** Shrinks any photo to a ~600px JPEG so it uploads fast on mobile data. */
export async function compressPhoto(file: File, max = 600, quality = 0.8): Promise<Blob> {
  const bmp = await createImageBitmap(file); // applies camera rotation
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("compress failed"))), "image/jpeg", quality),
  );
}
