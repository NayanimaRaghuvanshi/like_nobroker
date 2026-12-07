"use client";
import Link from "next/link";
import { BHK_OPTIONS, bhkLabel, furnishingLabel } from "@/lib/constants";
import { CITIES } from "@/lib/data/geo";
import type { SearchAlert } from "@/lib/types";
import { cn, formatINRShort, titleCase } from "@/lib/utils";

export function alertSummary(a: SearchAlert) {
  const bhk = a.bhkTypes.length ? a.bhkTypes.map(bhkLabel).join("/") : "Any BHK";
  const where = a.localities.length ? a.localities.map(titleCase).join(", ") : CITIES.find((c) => c.slug === a.city)?.name ?? a.city;
  const budget = a.minBudget || a.maxBudget ? `, ${a.minBudget ? formatINRShort(a.minBudget) : "₹0"}–${a.maxBudget ? formatINRShort(a.maxBudget) : "Any"}` : "";
  const furn = a.furnishing.length ? `, ${a.furnishing.map(furnishingLabel).join("/")}` : "";
  return `${bhk} in ${where}${budget}${furn}`;
}

export function alertQuery(a: SearchAlert) {
  const q = new URLSearchParams();
  if (a.bhkTypes.length) q.set("bhk", a.bhkTypes.join(","));
  if (a.minBudget) q.set("minRent", String(a.minBudget));
  if (a.maxBudget) q.set("maxRent", String(a.maxBudget));
  if (a.furnishing.length) q.set("furnishing", a.furnishing.join(","));
  return `/flats-for-rent/${a.city}${a.localities.length === 1 ? `/${a.localities[0]}` : ""}${q.size ? `?${q}` : ""}`;
}

export function AlertCard({ a, matches, onEdit, onTogglePause, onDelete, onChannels }: {
  a: SearchAlert & { matchCount?: number }; matches: number; onEdit: () => void; onTogglePause: () => void; onDelete: () => void;
  onChannels: (c: SearchAlert["channels"]) => void;
}) {
  return (
    <article className="card p-4 lg:p-5">
      <div className="font-semibold">🔔 {alertSummary(a)}</div>
      <div className="mt-1 text-sm text-text-secondary">
        <span className={a.isActive ? "text-success" : "text-text-muted"}>{a.isActive ? "Active" : "Paused"}</span> • {matches} matching listing{matches === 1 ? "" : "s"}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-sm">
        {(["email", "push", "whatsapp"] as const).map((ch) => (
          <label key={ch} className="flex cursor-pointer items-center gap-2">
            <span className={cn("relative inline-flex h-5 w-9 items-center rounded-full transition-colors", a.channels[ch] ? "bg-primary" : "bg-border-hover")}>
              <input type="checkbox" className="sr-only" checked={a.channels[ch]} onChange={() => onChannels({ ...a.channels, [ch]: !a.channels[ch] })} />
              <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow transition-transform", a.channels[ch] ? "translate-x-4" : "translate-x-0.5")} />
            </span>
            {ch === "whatsapp" ? "WhatsApp" : ch[0].toUpperCase() + ch.slice(1)}
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-1 border-t border-border pt-3">
        <Link href={alertQuery(a)} className="btn-ghost btn-sm">View Matches</Link>
        <button onClick={onEdit} className="btn-ghost btn-sm">Edit</button>
        <button onClick={onTogglePause} className="btn-ghost btn-sm">{a.isActive ? "Pause" : "Resume"}</button>
        <button onClick={onDelete} className="btn-ghost btn-sm text-error hover:bg-error-light">Delete</button>
      </div>
    </article>
  );
}

export const ALERT_BHK = BHK_OPTIONS;
