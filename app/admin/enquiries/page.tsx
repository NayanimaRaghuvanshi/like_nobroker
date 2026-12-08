import Link from "next/link";
import { Badge } from "@/components/shared/Badge";
import { enquiries, properties, syncDb, users } from "@/lib/db";
import { formatDate, propertyUrl, timeAgo, titleCase } from "@/lib/utils";

export const metadata = { title: "Enquiries & Visits" };

const STATUS: Record<string, { label: string; v: "pending" | "active" | "neutral" | "rejected" }> = {
  sent: { label: "New", v: "pending" }, viewed: { label: "Viewed", v: "neutral" }, responded: { label: "Responded", v: "active" },
  visit_scheduled: { label: "Visit requested", v: "pending" }, closed: { label: "Closed", v: "neutral" }, declined: { label: "Declined", v: "rejected" },
};

/** Sample-data owners (seeded, never signed up) can't see their enquiries, so flag them. */
const isSampleOwner = (id: string) => /^u-owner-\d+$/.test(id) && !users.byId(id)?.passwordHash;

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  await syncDb();
  const type = (await searchParams).type === "all" ? "all" : "visits";
  const all = [...enquiries.all()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const isVisit = (e: (typeof all)[number]) => e.status === "visit_scheduled" || e.channel === "visit" || !!e.visitDate;
  const list = type === "visits" ? all.filter(isVisit) : all;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl lg:text-3xl">Enquiries &amp; Visit Requests</h1>
          <p className="mt-1 text-sm text-text-secondary">Every request tenants send to owners. Owners see their own under Dashboard → Enquiries.</p>
        </div>
        <div className="flex rounded-lg border border-border bg-surface p-1 text-sm font-medium">
          <Link href="?type=visits" className={`rounded-md px-3 py-1.5 ${type === "visits" ? "bg-primary text-white" : "text-text-secondary"}`}>Visit requests ({all.filter(isVisit).length})</Link>
          <Link href="?type=all" className={`rounded-md px-3 py-1.5 ${type === "all" ? "bg-primary text-white" : "text-text-secondary"}`}>All enquiries ({all.length})</Link>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-10 text-center text-text-secondary">No {type === "visits" ? "visit requests" : "enquiries"} yet.</div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Received</th><th className="px-4 py-3">Property</th><th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Owner</th><th className="px-4 py-3">Visit</th><th className="px-4 py-3">Message</th><th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map((e) => {
                const p = properties.byId(e.propertyId);
                const seeker = users.byId(e.seekerId);
                const owner = users.byId(e.ownerId);
                const st = STATUS[e.status] ?? { label: e.status, v: "neutral" as const };
                return (
                  <tr key={e.id} className="border-t border-border align-top">
                    <td className="whitespace-nowrap px-4 py-3">{formatDate(e.createdAt)}<div className="text-xs text-text-muted">{timeAgo(e.createdAt)}</div></td>
                    <td className="px-4 py-3">
                      {p ? <Link href={propertyUrl(p)} className="font-medium text-primary hover:underline">{p.bhkType} in {titleCase(p.locality.replace(/-/g, " "))}</Link> : "Deleted listing"}
                      {p && <div className="text-xs text-text-muted">{p.ref} · ₹{p.monthlyRent.toLocaleString("en-IN")}/mo</div>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{seeker?.name ?? "—"}</div>
                      {seeker && <a href={`tel:+91${seeker.phone}`} className="text-xs text-primary hover:underline">+91 {seeker.phone}</a>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">{owner?.name ?? "—"}</div>
                      {owner && <a href={`tel:+91${owner.phone}`} className="text-xs text-primary hover:underline">+91 {owner.phone}</a>}
                      {isSampleOwner(e.ownerId) && <div className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">Sample listing — no real owner</div>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {e.visitDate ? <>{new Date(e.visitDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}<div className="text-xs text-text-muted">{e.visitTime ?? ""}</div></> : "—"}
                    </td>
                    <td className="max-w-[260px] px-4 py-3 text-text-secondary">{e.message || "—"}</td>
                    <td className="px-4 py-3"><Badge variant={st.v} icon={false}>{st.label}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
