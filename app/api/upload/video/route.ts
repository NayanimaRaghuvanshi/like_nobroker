import { apiError, json, requireUser, withDb } from "@/lib/api";
import { MAX_VIDEO_BYTES, VIDEO_TYPES, putFile } from "@/lib/storage";

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return apiError(400, "No file uploaded");
  if (!VIDEO_TYPES.includes(file.type)) return apiError(415, "Only MP4, WebM or MOV videos are allowed");
  if (file.size > MAX_VIDEO_BYTES) return apiError(413, "Video must be under 100MB");
  return json({ url: await putFile(file) }, 201);
}

export const POST = withDb(handlePOST);
