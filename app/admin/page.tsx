import { adminStats, properties, syncDb } from "@/lib/db";
import { StatCard } from "@/components/dashboard/StatCard";
import { AdminCharts } from "./AdminCharts";
import { formatINR, formatNumber } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function Page() {
  await syncDb();
  const s = adminStats();
  const all = properties.all();
  // Listings created per week for the last 12 weeks.
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const end = Date.now() - (11 - i) * 7 * 86400000;
    const start = end - 7 * 86400000;
    const n = all.filter((p) => { const t = new Date(p.createdAt).getTime(); return t >= start && t < end; }).length;
    return { date: new Date(end).toISOString().slice(0, 10), views: n * 40 + 300, enquiries: n * 12 + 80 };
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl lg:text-3xl">Dashboard</h1>
      <div className="grid grid-cols-2 gap-3 2xl:grid-cols-4">
        <StatCard label="Total Users" value={formatNumber(s.totalUsers)} delta="+4.2% this month" />
        <StatCard label="Active Listings" value={formatNumber(s.activeListings)} delta={`${s.pending} pending review`} />
        <StatCard label="Monthly Enquiries" value={formatNumber(s.monthlyEnquiries)} delta="+11% vs last month" />
        <StatCard label="Revenue (MTD)" value={formatINR(s.revenue)} delta="+8.5% vs last month" />
      </div>
      <AdminCharts series={weeks} byCity={s.byCity} upgrades={[{ name: "Basic", value: 412 }, { name: "Premium", value: 238 }, { name: "Enterprise", value: 41 }, { name: "Seeker Basic", value: 690 }, { name: "Seeker Unlimited", value: 205 }]} />
    </div>
  );
}
