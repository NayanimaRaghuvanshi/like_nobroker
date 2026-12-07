"use client";
import Link from "next/link";
import { SmartImage } from "@/components/shared/SmartImage";
import { bhkLabel, furnishingLabel } from "@/lib/constants";
import type { Property } from "@/lib/types";
import { cn, floorLabel, formatDate, formatINR, formatNumber, propertyUrl, titleCase } from "@/lib/utils";

type Row = { label: string; get: (p: Property) => React.ReactNode; best?: (ps: Property[]) => string | null };
const has = (a: string) => (p: Property) => (p.amenities.includes(a) ? "✅" : "❌");
const minBy = (f: (p: Property) => number) => (ps: Property[]) => ps.length > 1 ? ps.reduce((a, b) => (f(b) < f(a) ? b : a)).id : null;
const maxBy = (f: (p: Property) => number) => (ps: Property[]) => ps.length > 1 ? ps.reduce((a, b) => (f(b) > f(a) ? b : a)).id : null;

const ROWS: Row[] = [
  { label: "Rent", get: (p) => `${formatINR(p.monthlyRent)}/mo`, best: minBy((p) => p.monthlyRent) },
  { label: "Area", get: (p) => `${formatNumber(p.builtUpArea)} sq.ft`, best: maxBy((p) => p.builtUpArea) },
  { label: "BHK", get: (p) => bhkLabel(p.bhkType) },
  { label: "Furnishing", get: (p) => furnishingLabel(p.furnishing) },
  { label: "Floor", get: (p) => floorLabel(p.floorNumber, p.totalFloors) },
  { label: "Deposit", get: (p) => formatINR(p.securityDeposit), best: minBy((p) => p.securityDeposit) },
  { label: "Lock-in", get: (p) => (p.lockInMonths ? `${p.lockInMonths} months` : "None"), best: minBy((p) => p.lockInMonths) },
  { label: "Parking", get: (p) => (p.parking === "none" ? "❌" : "✅") },
  { label: "Gym", get: has("gym") },
  { label: "Swimming Pool", get: has("pool") },
  { label: "Lift", get: has("lift") },
  { label: "Security", get: has("security") },
  { label: "Locality", get: (p) => titleCase(p.locality) },
  { label: "Posted Date", get: (p) => formatDate(p.createdAt), best: maxBy((p) => new Date(p.createdAt).getTime()) },
];

export function CompareTable({ items, action }: { items: Property[]; action: (p: Property) => React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-[600px] text-sm">
        <thead>
          <tr>
            <th className="w-36 bg-slate-50 px-4 py-3 text-left" />
            {items.map((p) => (
              <th key={p.id} className="px-4 py-3 text-left align-top font-normal">
                <Link href={propertyUrl(p)} className="block hover:text-primary">
                  <SmartImage src={p.photos[0]?.url} alt="" className="mb-2 h-28 w-full rounded-lg" />
                  <span className="font-semibold">{bhkLabel(p.bhkType)}, {titleCase(p.locality)}</span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => {
            const best = r.best?.(items);
            return (
              <tr key={r.label} className="border-t border-border">
                <th scope="row" className="bg-slate-50 px-4 py-2.5 text-left font-medium text-text-secondary">{r.label}</th>
                {items.map((p) => <td key={p.id} className={cn("px-4 py-2.5", best === p.id && "bg-success-light font-semibold text-success")}>{r.get(p)}</td>)}
              </tr>
            );
          })}
          <tr className="border-t border-border">
            <th className="bg-slate-50" />
            {items.map((p) => <td key={p.id} className="px-4 py-3">{action(p)}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
