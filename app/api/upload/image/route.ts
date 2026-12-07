import { apiError, json, requireUser, withDb } from "@/lib/api";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, putFile } from "@/lib/storage";

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return apiError(400, "No file uploaded");
  if (!IMAGE_TYPES.includes(file.type)) return apiError(415, "Only JPEG, PNG or WebP images are allowed");
  if (file.size > MAX_IMAGE_BYTES) return apiError(413, "Image must be under 5MB");
  return json({ url: await putFile(file) }, 201);
}

export const POST = withDb(handlePOST);
