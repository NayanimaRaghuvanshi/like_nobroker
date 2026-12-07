"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Checkbox } from "@/components/ui/Checkbox";
import { RangeSlider } from "@/components/ui/RangeSlider";
import {
  AGE_OPTIONS, AMENITIES, AVAILABILITY_OPTIONS, BHK_OPTIONS, FACING_OPTIONS, FLOOR_OPTIONS, FURNISHING_OPTIONS, TENANT_OPTIONS,
} from "@/lib/constants";
import { activeFilterCount } from "@/lib/search";
import type { SearchParams } from "@/lib/types";
import { cn } from "@/lib/utils";

const FILTER_AMENITIES = ["parking", "gym", "pool", "lift", "security", "power_backup", "water_supply", "clubhouse", "gas_pipeline", "intercom"];
const PROPERTY_TYPE_FILTER = [
  { value: "apartment", label: "Apartment" },
  { value: "independent_house", label: "Independent House" },
  { value: "builder_floor", label: "Builder Floor" },
  { value: "villa", label: "Villa" },
];
export const BUDGET_MAX = 100000;

function Section({ title, defaultOpen, children, count }: { title: string; defaultOpen?: boolean; children: React.ReactNode; count?: number }) {
  const [open, setOpen] = useState(!!defaultOpen);
  return (
    <div className="border-b border-border py-3 last:border-0">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between py-1 text-sm font-semibold">
        <span>{title}{count ? <span className="ml-1.5 rounded-full bg-primary-light px-1.5 text-xs text-primary">{count}</span> : null}</span>
        <ChevronDown className={cn("h-4 w-4 text-text-secondary transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="mt-2 animate-slide-down">{children}</div>}
    </div>
  );
}

type ListKey = "bhk" | "furnishing" | "tenant" | "amenities" | "floor" | "facing" | "age" | "type";

/** Same filter sections rendered as a desktop sidebar or inside the mobile bottom sheet. */
export function FilterPanel({ value, onChange, mode = "sidebar" }: { value: SearchParams; onChange: (v: SearchParams) => void; mode?: "sidebar" | "bottomsheet" }) {
  const [moreAmenities, setMoreAmenities] = useState(false);
  const toggle = (key: ListKey, v: string) => {
    const cur = (value[key] as string[] | undefined) ?? [];
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    onChange({ ...value, [key]: next.length ? next : undefined, page: undefined });
  };
  const list = (key: ListKey, options: readonly { value: string; label: string }[]) =>
    options.map((o) => (
      <Checkbox key={o.value} label={o.label} checked={((value[key] as string[] | undefined) ?? []).includes(o.value)} onChange={() => toggle(key, o.value)} />
    ));
  const amenityOpts = AMENITIES.filter((a) => FILTER_AMENITIES.includes(a.value));

  return (
    <div className={cn(mode === "sidebar" && "rounded-xl border border-border bg-surface p-5")}>
      {mode === "sidebar" && (
        <div className="flex items-center justify-between pb-2">
          <h2 className="font-heading text-base font-semibold lg:text-base">Filters</h2>
          {activeFilterCount(value) > 0 && <span className="text-xs text-text-secondary">{activeFilterCount(value)} applied</span>}
        </div>
      )}
      <Section title="BHK Type" defaultOpen count={value.bhk?.length}>
        <div className="grid grid-cols-2">{list("bhk", BHK_OPTIONS)}</div>
      </Section>
      <Section title="Budget" defaultOpen count={value.minRent || value.maxRent ? 1 : 0}>
        <RangeSlider
          min={0} max={BUDGET_MAX} step={500}
          value={[value.minRent ?? 0, value.maxRent ?? BUDGET_MAX]}
          onChange={([lo, hi]) => onChange({ ...value, minRent: lo || undefined, maxRent: hi >= BUDGET_MAX ? undefined : hi, page: undefined })}
        />
      </Section>
      <Section title="Furnishing" defaultOpen count={value.furnishing?.length}>{list("furnishing", FURNISHING_OPTIONS)}</Section>
      <Section title="Availability" defaultOpen count={value.availability && value.availability !== "any" ? 1 : 0}>
        {AVAILABILITY_OPTIONS.map((o) => (
          <Checkbox key={o.value} type="radio" name={`availability-${mode}`} label={o.label} checked={(value.availability ?? "any") === o.value}
            onChange={() => onChange({ ...value, availability: o.value === "any" ? undefined : o.value, page: undefined })} />
        ))}
      </Section>
      <Section title="Preferred Tenant" count={value.tenant?.length}>{list("tenant", TENANT_OPTIONS.filter((t) => t.value !== "working_professional"))}</Section>
      <Section title="Amenities" count={value.amenities?.length}>
        {list("amenities", moreAmenities ? amenityOpts : amenityOpts.slice(0, 6))}
        <button type="button" onClick={() => setMoreAmenities(!moreAmenities)} className="mt-1 px-1 text-xs font-medium text-primary">{moreAmenities ? "Show less" : `Show ${amenityOpts.length - 6} more`}</button>
      </Section>
      <Section title="Floor" count={value.floor?.length}><div className="grid grid-cols-2">{list("floor", FLOOR_OPTIONS)}</div></Section>
      <Section title="Facing" count={value.facing?.length}><div className="grid grid-cols-2">{list("facing", FACING_OPTIONS)}</div></Section>
      <Section title="Property Age" count={value.age?.length}>{list("age", AGE_OPTIONS)}</Section>
      <Section title="Property Type" count={value.type?.length}>{list("type", PROPERTY_TYPE_FILTER)}</Section>
      {mode === "sidebar" && (
        <button type="button" onClick={() => onChange({ sort: value.sort })} className="mt-3 text-sm font-medium text-primary hover:underline disabled:text-text-muted" disabled={!activeFilterCount(value)}>
          Clear All Filters
        </button>
      )}
    </div>
  );
}
