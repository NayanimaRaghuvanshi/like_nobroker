import { withDb } from "@/lib/api";
import { getFile } from "@/lib/storage";

async function handleGET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const f = getFile((await params).id);
  if (!f) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(f.data), {
    headers: { "Content-Type": f.type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}

export const GET = withDb(handleGET);
