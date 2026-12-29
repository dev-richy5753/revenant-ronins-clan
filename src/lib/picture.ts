/** Shrinks a picked picture to a square data URL small enough to store. */
export async function toDataUrl(file: File, size = 480, quality = 0.72) {
  if (!file.type.startsWith("image/")) throw new Error("That file isn't a picture.");
  if (file.size > 12_000_000) throw new Error("That picture is over 12 MB.");
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser can't resize pictures.");
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close?.();
  return canvas.toDataURL("image/webp", quality);
}
