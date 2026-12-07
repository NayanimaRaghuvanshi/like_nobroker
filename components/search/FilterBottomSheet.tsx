"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { FilterPanel } from "./FilterPanel";
import { toQueryString } from "@/lib/search";
import type { SearchParams } from "@/lib/types";
import { formatNumber } from "@/lib/utils";

/** Full-screen slide-up filter sheet with a live "Apply (N results)" count. */
export function FilterBottomSheet({ open, onClose, value, onApply, city, locality }: {
  open: boolean; onClose: () => void; value: SearchParams; onApply: (v: SearchParams) => void; city?: string; locality?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => { if (open) setDraft(value); }, [open, value]);
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      const qs = toQueryString(draft, { city, locality, perPage: "1" });
      fetch(`/api/properties?${qs}`, { signal: ctrl.signal }).then((r) => r.json()).then((d) => setCount(d.total)).catch(() => {});
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [draft, open, city, locality]);
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Filters" className="fixed inset-0 z-[80] flex flex-col bg-surface animate-slide-up">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <button onClick={onClose} aria-label="Close filters" className="p-1"><X className="h-6 w-6" /></button>
        <h2 className="font-heading text-lg font-semibold lg:text-lg">Filters</h2>
        <button onClick={() => setDraft({ sort: draft.sort })} className="text-sm font-medium text-primary">Clear all</button>
      </div>
      <div className="flex-1 overflow-y-auto px-4"><FilterPanel mode="bottomsheet" value={draft} onChange={setDraft} /></div>
      <div className="border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <button onClick={() => { onApply(draft); onClose(); }} className="btn-primary w-full">
          Apply {count != null && `(${formatNumber(count)} results)`}
        </button>
      </div>
    </div>,
    document.body,
  );
}
