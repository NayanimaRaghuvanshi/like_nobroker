import { apiError, json, requireUser } from "@/lib/api";
import { MAX_VIDEO_BYTES, putFile } from "@/lib/storage";

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return apiError(400, "No file uploaded");
  if (!file.type.startsWith("video/")) return apiError(415, "Only video files are allowed");
  if (file.size > MAX_VIDEO_BYTES) return apiError(413, "Video must be under 100MB");
  return json({ url: await putFile(file) }, 201);
}
