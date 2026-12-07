import { properties, users, syncDb } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Users" };

export default async function Page() {
  await syncDb();
  const list = users.all();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl lg:text-3xl">User Management <span className="text-base font-normal text-text-secondary">({list.length})</span></h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-text-secondary">
            <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Phone</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3 text-right">Listings</th><th className="px-4 py-3">Joined</th></tr>
          </thead>
          <tbody>
            {list.map((u) => (
              <tr key={u.id} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{u.name ?? "—"}<div className="text-xs text-text-muted">{u.email}</div></td>
                <td className="px-4 py-3 tabular-nums">+91 {u.phone}</td>
                <td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3 capitalize">{u.subscriptionPlan}</td>
                <td className="px-4 py-3 text-right tabular-nums">{properties.byOwner(u.id).length}</td>
                <td className="px-4 py-3">{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
