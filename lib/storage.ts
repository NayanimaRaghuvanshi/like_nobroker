import "server-only";
/**
 * File storage. Production: S3 (ap-south-1) or Cloudinary signed uploads.
 * Demo: files are kept in process memory and served by /api/upload/file/[id].
 */
const g = globalThis as unknown as { __ffFiles?: Map<string, { type: string; data: Uint8Array }> };
const files = (g.__ffFiles ??= new Map());

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export async function putFile(file: File) {
  const id = crypto.randomUUID();
  files.set(id, { type: file.type, data: new Uint8Array(await file.arrayBuffer()) });
  return `/api/upload/file/${id}`;
}

export function getFile(id: string) {
  return files.get(id) ?? null;
}
