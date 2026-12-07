"use client";
import Link from "next/link";
import { useState } from "react";
import { SmartImage } from "@/components/shared/SmartImage";
import { Modal } from "@/components/shared/Modal";
import { StatusBadge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { toast } from "@/components/shared/Toast";
import { api } from "@/lib/client-api";
import { CITIES } from "@/lib/data/geo";
import { bhkLabel } from "@/lib/constants";
import type { Property } from "@/lib/types";
import { cn, formatINR, propertyUrl, timeAgo, titleCase } from "@/lib/utils";

type Item = Property & { ownerName: string };

export function ModerationQueue({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const [selected, setSelected] = useState<string[]>([]);
  const [city, setCity] = useState("");
  const [reject, setReject] = useState<{ ids: string[]; mode: "reject" | "changes" } | null>(null);
  const [reason, setReason] = useState("");
  const [flagged, setFlagged] = useState<Record<string, number[]>>({});
  const list = items.filter((p) => !city || p.city === city);

  async function approve(ids: string[]) {
    await Promise.all(ids.map((id) => api(`/api/admin/listings/${id}/verify`, { method: "POST" })));
    setItems((xs) => xs.filter((x) => !ids.includes(x.id)));
    setSelected([]);
    toast(`${ids.length} listing${ids.length > 1 ? "s" : ""} approved ✅`, "success");
  }
  async function doReject() {
    if (!reject || reason.trim().length < 3) return toast("Please give a reason", "error");
    const text = reject.mode === "changes" ? `Changes requested: ${reason}` : reason;
    await Promise.all(reject.ids.map((id) => api(`/api/admin/listings/${id}/reject`, { method: "POST", json: { reason: text } })));
    setItems((xs) => xs.filter((x) => !reject.ids.includes(x.id)));
    setSelected([]);
    toast(reject.mode === "changes" ? "Changes requested from owner 📝" : "Listing rejected", "info");
    setReject(null); setReason("");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl lg:text-3xl">Listings Moderation <span className="text-base font-normal text-text-secondary">({list.length} in queue)</span></h1>
        <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)} className="h-10 rounded-lg border border-border bg-surface px-3 text-sm">
          <option value="">All cities</option>{CITIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </div>
      {selected.length > 0 && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center gap-2 rounded-xl bg-text-primary p-3 text-white shadow-lg">
          <span className="text-sm">{selected.length} selected</span>
          <button onClick={() => void approve(selected)} className="btn btn-sm bg-success px-3 text-white">Approve ✅</button>
          <button onClick={() => setReject({ ids: selected, mode: "reject" })} className="btn btn-sm bg-error px-3 text-white">Reject ❌</button>
          <button onClick={() => setSelected([])} className="ml-auto text-sm text-slate-300">Clear</button>
        </div>
      )}
      {list.length === 0 ? <EmptyState illustration="inbox" title="Queue is empty 🎉" description="All listings have been reviewed." /> : (
        <div className="space-y-4">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-primary" checked={selected.length === list.length} onChange={() => setSelected(selected.length === list.length ? [] : list.map((x) => x.id))} /> Select all</label>
          {list.map((p) => (
            <article key={p.id} className="rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-start gap-3">
                <input type="checkbox" aria-label={`Select ${p.ref}`} className="mt-1 accent-primary" checked={selected.includes(p.id)} onChange={() => setSelected((s) => s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id])} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={propertyUrl(p)} target="_blank" className="font-semibold hover:text-primary">{bhkLabel(p.bhkType)}, {titleCase(p.locality)} · {CITIES.find((c) => c.slug === p.city)?.name}</Link>
                    <StatusBadge status={p.status} />
                  </div>
                  <div className="text-sm text-text-secondary">{formatINR(p.monthlyRent)}/mo • Owner: {p.ownerName} • {p.ref} • submitted {timeAgo(p.createdAt)}</div>
                </div>
                <div className="flex gap-1.5">
                  <button onClick={() => void approve([p.id])} className="btn btn-sm bg-success-light px-3 text-success hover:bg-success hover:text-white">Approve ✅</button>
                  <button onClick={() => setReject({ ids: [p.id], mode: "changes" })} className="btn btn-sm bg-warning-light px-3 text-warning hover:bg-warning hover:text-white">Request Changes 📝</button>
                  <button onClick={() => setReject({ ids: [p.id], mode: "reject" })} className="btn btn-sm bg-error-light px-3 text-error hover:bg-error hover:text-white">Reject ❌</button>
                </div>
              </div>
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {p.photos.map((ph, i) => {
                  const isFlagged = flagged[p.id]?.includes(i);
                  return (
                    <button key={i} title={isFlagged ? "Flagged as stock/fake" : "Click to flag as stock/fake"} onClick={() => setFlagged((f) => ({ ...f, [p.id]: isFlagged ? f[p.id].filter((x) => x !== i) : [...(f[p.id] ?? []), i] }))}
                      className={cn("relative h-24 w-32 shrink-0 overflow-hidden rounded-lg ring-2", isFlagged ? "ring-error" : "ring-transparent")}>
                      <SmartImage src={ph.url} alt={ph.label ?? ""} className="h-full w-full" />
                      <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white">{ph.label}</span>
                      {isFlagged && <span className="absolute right-1 top-1 rounded bg-error px-1 text-[10px] font-bold text-white">FLAG</span>}
                    </button>
                  );
                })}
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal open={!!reject} onClose={() => setReject(null)} title={reject?.mode === "changes" ? "Request changes" : `Reject ${reject?.ids.length ?? 0} listing(s)`}>
        <label className="label" htmlFor="reason">Reason (sent to the owner)</label>
        <textarea id="reason" rows={4} className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={reject?.mode === "changes" ? "e.g. Please add photos of the kitchen and bathrooms" : "e.g. Stock photos detected"} />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["Stock/fake photos", "Duplicate listing", "Incorrect rent", "Broker posing as owner", "Blurry photos"].map((r) => <button key={r} type="button" onClick={() => setReason(r)} className="chip px-2.5 py-1 text-xs">{r}</button>)}
        </div>
        <button onClick={() => void doReject()} className={cn("btn mt-5 w-full px-6 py-3 text-white", reject?.mode === "changes" ? "bg-warning" : "bg-error")}>Confirm</button>
      </Modal>
    </div>
  );
}
