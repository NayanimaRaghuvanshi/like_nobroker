import { apiError, json, parseBody, requireUser } from "@/lib/api";
import { localities, reviews } from "@/lib/db";
import { reviewSchema } from "@/lib/validations";

type Ctx = { params: Promise<{ city: string; slug: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const { city, slug } = await params;
  const l = localities.get(city, slug);
  if (!l) return apiError(404, "Locality not found");
  return json({ items: reviews.byLocality(l.id) });
}

export async function POST(req: Request, { params }: Ctx) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const { city, slug } = await params;
  const l = localities.get(city, slug);
  if (!l) return apiError(404, "Locality not found");
  const body = await parseBody(req, reviewSchema);
  if ("error" in body) return body.error;
  return json({ review: reviews.create({ ...body.data, localityId: l.id, userName: auth.user.name ?? "FlatFinder user" }) }, 201);
}
