"use client";
import { formatINR } from "@/lib/utils";

/** Dual-thumb range slider with min/max number inputs. */
export function RangeSlider({ min, max, step, value, onChange }: {
  min: number; max: number; step: number; value: [number, number]; onChange: (v: [number, number]) => void;
}) {
  const [lo, hi] = value;
  const pct = (v: number) => ((v - min) / (max - min)) * 100;
  return (
    <div>
      <div className="relative h-6">
        <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-border" />
        <div className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-primary" style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }} />
        <input type="range" aria-label="Minimum budget" min={min} max={max} step={step} value={lo} onChange={(e) => onChange([Math.min(Number(e.target.value), hi - step), hi])} className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent" />
        <input type="range" aria-label="Maximum budget" min={min} max={max} step={step} value={hi} onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo + step)])} className="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent" />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <label className="flex-1">
          <span className="sr-only">Min rent</span>
          <input type="number" inputMode="numeric" value={lo} min={min} max={hi} step={step} onChange={(e) => onChange([Math.max(min, Math.min(Number(e.target.value) || 0, hi)), hi])} className="input px-3 py-2 text-sm tabular-nums" />
        </label>
        <span className="text-text-muted">–</span>
        <label className="flex-1">
          <span className="sr-only">Max rent</span>
          <input type="number" inputMode="numeric" value={hi} min={lo} max={max} step={step} onChange={(e) => onChange([lo, Math.min(max, Math.max(Number(e.target.value) || 0, lo))])} className="input px-3 py-2 text-sm tabular-nums" />
        </label>
      </div>
      <div className="mt-1 flex justify-between text-xs text-text-muted"><span>{formatINR(min)}</span><span>{formatINR(max)}{hi >= max ? "+" : ""}</span></div>
    </div>
  );
}
