import { properties, users } from "@/lib/db";
import { ModerationQueue } from "./ModerationQueue";

export const metadata = { title: "Listings Moderation" };

export default function Page() {
  const queue = properties.pendingReview().slice(0, 60).map((p) => ({ ...p, ownerName: users.byId(p.ownerId)?.name ?? "Unknown" }));
  return <ModerationQueue initial={queue} />;
}
