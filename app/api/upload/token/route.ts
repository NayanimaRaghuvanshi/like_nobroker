import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { apiError, json } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import { BLOB_ENABLED, IMAGE_TYPES, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, VIDEO_TYPES } from "@/lib/storage";

/** Tells the browser whether it should upload straight to Vercel Blob. */
export function GET() {
  return json({ direct: BLOB_ENABLED });
}

/** Issues short-lived client tokens for direct-to-Blob uploads (bypasses the 4.5 MB function body limit). */
export async function POST(req: Request) {
  if (!BLOB_ENABLED) return apiError(501, "Direct uploads are not configured");
  const body = (await req.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        const user = await getCurrentUser();
        if (!user) throw new Error("Login required");
        const video = clientPayload === "video";
        return {
          allowedContentTypes: video ? VIDEO_TYPES : IMAGE_TYPES,
          maximumSizeInBytes: video ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES,
          addRandomSuffix: true,
          tokenPayload: user.id,
        };
      },
      onUploadCompleted: async () => {},
    });
    return NextResponse.json(result);
  } catch (e) {
    return apiError(400, (e as Error).message);
  }
}
