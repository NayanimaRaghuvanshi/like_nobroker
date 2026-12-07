"use client";
import dynamic from "next/dynamic";
import { BarsByCity } from "@/components/dashboard/BarsByCity";

const Line = dynamic(() => import("@/components/dashboard/AnalyticsChart").then((m) => m.ViewsEnquiriesChart), { ssr: false, loading: () => <div className="skeleton h-[280px]" /> });
const Pie = dynamic(() => import("@/components/dashboard/AnalyticsChart").then((m) => m.SourcesPie), { ssr: false, loading: () => <div className="skeleton h-[280px]" /> });

export function AdminCharts({ series, byCity, upgrades }: { series: { date: string; views: number; enquiries: number }[]; byCity: { city: string; listings: number }[]; upgrades: { name: string; value: number }[] }) {
  return (
    <div className="grid gap-6 2xl:grid-cols-2">
      <div className="rounded-xl border border-border bg-surface p-5"><h2 className="mb-1 text-lg lg:text-lg">Listings &amp; Enquiries over time</h2><p className="mb-3 text-xs text-text-secondary">Weekly, last 12 weeks (views = new listing impressions)</p><Line data={series} /></div>
      <div className="rounded-xl border border-border bg-surface p-5"><h2 className="mb-4 text-lg lg:text-lg">City-wise distribution</h2><BarsByCity data={byCity} /></div>
      <div className="rounded-xl border border-border bg-surface p-5 2xl:col-span-2"><h2 className="mb-4 text-lg lg:text-lg">Plan upgrades (this quarter)</h2><Pie data={upgrades} /></div>
    </div>
  );
}
