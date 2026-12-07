import "server-only";
import { put } from "@vercel/blob";

/**
 * File storage. With BLOB_READ_WRITE_TOKEN (Vercel Blob store connected to the project) files
 * go to Vercel Blob; browsers upload directly via /api/upload/token. Otherwise (local dev) files
 * are kept in process memory and served by /api/upload/file/[id].
 */
export const BLOB_ENABLED = !!process.env.BLOB_READ_WRITE_TOKEN;

const g = globalThis as unknown as { __ffFiles?: Map<string, { type: string; data: Uint8Array }> };
const files = (g.__ffFiles ??= new Map());

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

export async function putFile(file: File, folder = "uploads") {
  if (BLOB_ENABLED) {
    const ext = file.name.split(".").pop() || file.type.split("/")[1] || "bin";
    const blob = await put(`${folder}/${crypto.randomUUID()}.${ext}`, file, { access: "public", contentType: file.type });
    return blob.url;
  }
  const id = crypto.randomUUID();
  files.set(id, { type: file.type, data: new Uint8Array(await file.arrayBuffer()) });
  return `/api/upload/file/${id}`;
}

export function getFile(id: string) {
  return files.get(id) ?? null;
}
