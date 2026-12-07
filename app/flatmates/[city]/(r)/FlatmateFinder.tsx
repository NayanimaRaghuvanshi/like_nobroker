"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { EmptyState } from "@/components/shared/EmptyState";
import { toast } from "@/components/shared/Toast";
import { Select } from "@/components/ui/Select";
import { useAuthStore } from "@/store/useAuthStore";
import { api } from "@/lib/client-api";
import { CITIES } from "@/lib/data/geo";
import type { FlatmateProfile } from "@/lib/types";
import { cn, formatINRShort, titleCase } from "@/lib/utils";

const TAGS = ["Vegetarian", "Non-veg", "Early riser", "Night owl", "Pet owner", "Non-smoker", "Fitness enthusiast", "Works from home", "Loves cooking", "Introvert", "Social"];

/** Compatibility = budget overlap (50) + locality (25) + shared lifestyle tags (25). */
export function compatibility(p: FlatmateProfile, me: { budget: number; locality: string; tags: string[] }) {
  const budget = me.budget >= p.budgetMin ? 50 : Math.max(0, 50 - ((p.budgetMin - me.budget) / 1000) * 10);
  const loc = !me.locality ? 15 : me.locality === p.locality ? 25 : 8;
  const shared = me.tags.length ? (p.lifestyle.filter((t) => me.tags.includes(t)).length / me.tags.length) * 25 : 12;
  return Math.round(Math.min(99, budget + loc + shared));
}

export function FlatmateFinder({ city, cityName, items: initialItems, localities, initial }: {
  city: string; cityName: string; items: FlatmateProfile[]; localities: { slug: string; name: string }[];
  initial: { locality?: string; budget?: number; gender?: string };
}) {
  const requireAuth = useAuthStore((s) => s.requireAuth);
  const [items, setItems] = useState(initialItems);
  const [kind, setKind] = useState<"have_room" | "need_room">("have_room");
  const [me, setMe] = useState({ budget: initial.budget ?? 15000, locality: initial.locality ?? "", tags: [] as string[], gender: initial.gender ?? "" });
  const [posting, setPosting] = useState(false);

  // "I need a room" shows people who HAVE a room, and vice versa.
  const list = useMemo(() => items
    .filter((p) => p.kind === (kind === "need_room" ? "have_room" : "need_room"))
    .filter((p) => !me.gender || p.gender === me.gender)
    .map((p) => ({ p, score: compatibility(p, me) }))
    .sort((a, b) => b.score - a.score), [items, kind, me]);

  return (
    <div className="container-ff py-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl">Flatmate Finder — {cityName}</h1>
          <p className="mt-1 text-text-secondary">Match with people on budget, locality and lifestyle.</p>
        </div>
        <button onClick={() => requireAuth(() => setPosting(true))} className="btn-accent">+ Post your profile</button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {CITIES.map((c) => <Link key={c.slug} href={`/flatmates/${c.slug}`} className={cn("chip px-2.5 py-1 text-xs", c.slug === city && "chip-selected")}>{c.name}</Link>)}
      </div>

      <div className="mt-6 inline-flex rounded-full bg-primary-light p-1" role="tablist">
        {([["need_room", "I need a room"], ["have_room", "I have a room"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={kind === k} onClick={() => setKind(k)} className={cn("rounded-full px-5 py-2 text-sm font-semibold", kind === k ? "bg-primary text-white" : "text-primary")}>{l}</button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[300px_1fr]">
        <aside className="h-fit space-y-4 rounded-xl border border-border bg-surface p-5 xl:sticky xl:top-24">
          <h2 className="font-heading text-base font-semibold lg:text-base">Your preferences</h2>
          <div><label className="label" htmlFor="fb">Budget (₹/month)</label><input id="fb" type="range" min={5000} max={40000} step={1000} value={me.budget} onChange={(e) => setMe({ ...me, budget: Number(e.target.value) })} className="w-full accent-primary" /><div className="text-sm font-semibold tabular-nums">Up to {formatINRShort(me.budget)}</div></div>
          <div><label className="label" htmlFor="fl">Preferred locality</label><Select id="fl" value={me.locality} onChange={(v) => setMe({ ...me, locality: v })} placeholder="Any locality" options={localities.map((l) => ({ value: l.slug, label: l.name }))} /></div>
          <div><label className="label" htmlFor="fg">Gender preference</label><Select id="fg" value={me.gender} onChange={(v) => setMe({ ...me, gender: v })} placeholder="Any" options={[{ value: "male", label: "Male" }, { value: "female", label: "Female" }]} /></div>
          <div>
            <div className="label">Lifestyle</div>
            <div className="flex flex-wrap gap-1.5">{TAGS.map((t) => <button key={t} onClick={() => setMe({ ...me, tags: me.tags.includes(t) ? me.tags.filter((x) => x !== t) : [...me.tags, t] })} className={cn("chip px-2.5 py-1 text-xs", me.tags.includes(t) && "chip-selected")}>{t}</button>)}</div>
          </div>
        </aside>
        <div>
          {list.length === 0 ? <EmptyState illustration="search" title="No profiles yet" description="Be the first — post your profile and we'll match you." /> : (
            <div className="grid gap-5 md:grid-cols-2">
              {list.map(({ p, score }) => (
                <article key={p.id} className="card p-5">
                  <div className="flex items-start gap-4">
                    <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold text-white", p.gender === "female" ? "bg-pink-400" : "bg-primary")}>{p.name[0]}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-sans text-base font-semibold lg:text-base">{p.name}, {p.age}</h3>
                        <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", score >= 75 ? "bg-success-light text-success" : score >= 50 ? "bg-accent-light text-accent-hover" : "bg-slate-100 text-text-secondary")}>{score}% match</span>
                      </div>
                      <div className="text-sm text-text-secondary">{p.occupation}</div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 text-sm">
                    <div className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-text-muted" /> {titleCase(p.locality)}</div>
                    <div>💰 {p.kind === "have_room" && p.roomRent ? `Room rent ${formatINRShort(p.roomRent)} • ${p.bhk?.replace("BHK", " BHK")} flat` : `Budget ${formatINRShort(p.budgetMin)}–${formatINRShort(p.budgetMax)}`}</div>
                  </div>
                  <p className="mt-2 text-sm text-text-secondary">{p.about}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">{p.lifestyle.map((t) => <span key={t} className={cn("rounded-full px-2 py-0.5 text-xs", me.tags.includes(t) ? "bg-primary text-white" : "bg-primary-light text-primary")}>{t}</span>)}</div>
                  <button onClick={() => requireAuth(() => toast(`Message request sent to ${p.name}`, "success"))} className="btn-primary btn-sm mt-4 w-full">Connect</button>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
      <PostProfileModal open={posting} onClose={() => setPosting(false)} city={city} localities={localities} onCreated={(p) => setItems((x) => [p, ...x])} />
    </div>
  );
}

function PostProfileModal({ open, onClose, city, localities, onCreated }: { open: boolean; onClose: () => void; city: string; localities: { slug: string; name: string }[]; onCreated: (p: FlatmateProfile) => void }) {
  const [d, setD] = useState({ kind: "need_room" as "have_room" | "need_room", name: "", age: "", gender: "male" as "male" | "female", occupation: "", locality: "", budget: "", about: "", tags: [] as string[] });
  return (
    <Modal open={open} onClose={onClose} title="Post your flatmate profile">
      <form className="space-y-3" onSubmit={async (e) => {
        e.preventDefault();
        if (!d.name || !d.age || !d.occupation || !d.locality || !d.budget) return toast("Please fill all fields", "error");
        try {
          const budget = Number(d.budget);
          const r = await api<{ profile: FlatmateProfile }>("/api/flatmates", { method: "POST", json: {
            kind: d.kind, name: d.name, age: Number(d.age), gender: d.gender, occupation: d.occupation, city, locality: d.locality,
            budgetMin: Math.round(budget * 0.8), budgetMax: budget, lifestyle: d.tags, roomRent: d.kind === "have_room" ? budget : undefined, about: d.about,
          } });
          onCreated(r.profile); toast("Profile posted!", "success"); onClose();
        } catch (err) { toast((err as Error).message, "error"); }
      }}>
        <div className="grid grid-cols-2 gap-2">
          {([["need_room", "I need a room"], ["have_room", "I have a room"]] as const).map(([k, l]) => <button type="button" key={k} onClick={() => setD({ ...d, kind: k })} className={cn("rounded-lg border px-3 py-2.5 text-sm font-medium", d.kind === k ? "border-2 border-primary bg-primary-light text-primary" : "border-border")}>{l}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input className="input" placeholder="Name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
          <input className="input" placeholder="Age" inputMode="numeric" value={d.age} onChange={(e) => setD({ ...d, age: e.target.value.replace(/\D/g, "") })} />
          <select className="input" value={d.gender} onChange={(e) => setD({ ...d, gender: e.target.value as "male" | "female" })}><option value="male">Male</option><option value="female">Female</option></select>
          <input className="input" placeholder="Occupation" value={d.occupation} onChange={(e) => setD({ ...d, occupation: e.target.value })} />
        </div>
        <Select value={d.locality} onChange={(v) => setD({ ...d, locality: v })} placeholder="Locality" options={localities.map((l) => ({ value: l.slug, label: l.name }))} />
        <input className="input" inputMode="numeric" placeholder={d.kind === "have_room" ? "Room rent (₹)" : "Max budget (₹)"} value={d.budget} onChange={(e) => setD({ ...d, budget: e.target.value.replace(/\D/g, "") })} />
        <div className="flex flex-wrap gap-1.5">{TAGS.map((t) => <button type="button" key={t} onClick={() => setD({ ...d, tags: d.tags.includes(t) ? d.tags.filter((x) => x !== t) : [...d.tags, t] })} className={cn("chip px-2.5 py-1 text-xs", d.tags.includes(t) && "chip-selected")}>{t}</button>)}</div>
        <textarea className="input" rows={3} maxLength={500} placeholder="A little about you…" value={d.about} onChange={(e) => setD({ ...d, about: e.target.value })} />
        <button className="btn-primary w-full">Post profile</button>
      </form>
    </Modal>
  );
}
