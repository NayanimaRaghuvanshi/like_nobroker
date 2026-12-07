"use client";
import { LayoutGrid, List, Map } from "lucide-react";
import { cn } from "@/lib/utils";

export type View = "list" | "grid" | "map";

export function ViewToggle({ value, onChange }: { value: View; onChange: (v: View) => void }) {
  const opts = [
    { v: "list" as const, Icon: List, label: "List" },
    { v: "grid" as const, Icon: LayoutGrid, label: "Grid" },
    { v: "map" as const, Icon: Map, label: "Map" },
  ];
  return (
    <div className="flex rounded-lg border border-border bg-surface p-0.5" role="radiogroup" aria-label="View">
      {opts.map(({ v, Icon, label }) => (
        <button key={v} role="radio" aria-checked={value === v} onClick={() => onChange(v)} className={cn("flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors", value === v ? "bg-primary text-white" : "text-text-secondary hover:text-primary")}>
          <Icon className="h-4 w-4" /> <span className="hidden md:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}
