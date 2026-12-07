"use client";
import { useState } from "react";
import { AMENITIES } from "@/lib/constants";
import { cn } from "@/lib/utils";

/**
 * included: present amenities as green chips (absent ones greyed when `showAbsent`).
 * full: every amenity as a selectable chip (used in forms/filters).
 */
export function AmenityGrid({ amenities, mode = "included", showAbsent, selected, onToggle }: {
  amenities: string[]; mode?: "included" | "full"; showAbsent?: boolean; selected?: string[]; onToggle?: (a: string) => void;
}) {
  const [query, setQuery] = useState("");
  if (mode === "full") {
    const list = AMENITIES.filter((a) => a.label.toLowerCase().includes(query.toLowerCase()));
    return (
      <div>
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter amenities…" className="input mb-3 py-2 text-sm" />
        <div className="flex flex-wrap gap-2">
          {list.map((a) => (
            <button type="button" key={a.value} onClick={() => onToggle?.(a.value)} className={cn("chip", selected?.includes(a.value) && "chip-selected")} aria-pressed={selected?.includes(a.value)}>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    );
  }
  const items = showAbsent ? AMENITIES : AMENITIES.filter((a) => amenities.includes(a.value));
  if (!items.length) return <p className="text-sm text-text-secondary">No society amenities listed.</p>;
  return (
    <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
      {items.map((a) => {
        const has = amenities.includes(a.value);
        return (
          <li key={a.value} className={cn("flex items-center gap-2 rounded-lg px-3 py-2 text-sm", has ? "bg-success-light text-success" : "bg-slate-50 text-text-muted line-through")}>
            <span aria-hidden>{has ? "✅" : "❌"}</span>
            <span className={has ? "text-text-primary" : ""}>{a.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
