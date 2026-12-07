"use client";
import { ArrowUpDown } from "lucide-react";
import { SORT_OPTIONS } from "@/lib/constants";

export function SortDropdown({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="relative flex items-center">
      <span className="sr-only">Sort by</span>
      <ArrowUpDown className="pointer-events-none absolute left-3 h-4 w-4 text-text-secondary" />
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 cursor-pointer appearance-none rounded-lg border border-border bg-surface pl-9 pr-4 text-sm font-medium outline-none focus:border-primary">
        {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
