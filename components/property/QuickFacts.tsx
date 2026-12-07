import { BedDouble, Building2, CalendarDays, Car, Compass, Hourglass, IndianRupee, Ruler, Sofa } from "lucide-react";
import { ageLabel, bhkLabel, facingLabel, furnishingLabel } from "@/lib/constants";
import type { Property } from "@/lib/types";
import { floorLabel, formatINR, formatNumber } from "@/lib/utils";

const PARKING = { none: "None", bike: "Bike", car: "Car", both: "Car + Bike" } as const;

export function QuickFacts({ p }: { p: Property }) {
  const facts = [
    { Icon: IndianRupee, label: "Rent", value: `${formatINR(p.monthlyRent)}/mo` },
    { Icon: Ruler, label: "Built-up Area", value: `${formatNumber(p.builtUpArea)} sq.ft` },
    { Icon: BedDouble, label: "BHK", value: `${bhkLabel(p.bhkType)} • ${p.bathrooms} Bath` },
    { Icon: Sofa, label: "Furnishing", value: furnishingLabel(p.furnishing) },
    { Icon: CalendarDays, label: "Available", value: p.availableImmediately ? "Immediately" : new Date(p.availableFrom!).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) },
    { Icon: Compass, label: "Facing", value: facingLabel(p.facing) },
    { Icon: Building2, label: "Floor", value: floorLabel(p.floorNumber, p.totalFloors) },
    { Icon: Hourglass, label: "Property Age", value: ageLabel(p.propertyAge) },
    { Icon: Car, label: "Parking", value: PARKING[p.parking] },
  ];
  return (
    <section aria-label="Quick facts" className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
      {facts.map(({ Icon, label, value }) => (
        <div key={label} className="flex items-start gap-3 bg-surface p-4">
          <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div>
            <div className="text-xs text-text-secondary">{label}</div>
            <div className="text-sm font-semibold">{value}</div>
          </div>
        </div>
      ))}
    </section>
  );
}
