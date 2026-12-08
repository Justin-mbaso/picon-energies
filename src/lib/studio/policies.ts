export const imageExtension = (type: string) => ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" } as Record<string, string>)[type];
export function validImageBytes(bytes: Buffer, type: string) {
  if (bytes.length < 12 || bytes.length > 5_000_000 || !imageExtension(type)) return false;
  if (type === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (type === "image/jpeg") return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (type === "image/gif") return ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6));
  return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
}
export function articleVersionError(existingSha: string | undefined, previousSlug: string | null, expectedSha: string | null) {
  if (!previousSlug && existingSha) return "slug_exists";
  if (previousSlug && (!existingSha || existingSha !== expectedSha)) return "article_changed";
  return null;
}
