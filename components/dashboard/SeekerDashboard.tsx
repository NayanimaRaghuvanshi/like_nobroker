"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Bell, Heart, MessageSquare, Scale, Settings } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { PropertyCard } from "@/components/property/PropertyCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { Modal } from "@/components/shared/Modal";
import { SmartImage } from "@/components/shared/SmartImage";
import { Badge } from "@/components/shared/Badge";
import { toast } from "@/components/shared/Toast";
import { Checkbox } from "@/components/ui/Checkbox";
import { Select } from "@/components/ui/Select";
import { ScheduleVisitModal } from "./ScheduleVisitModal";
import { CompareTable } from "./CompareTable";
import { AlertCard } from "./AlertCard";
import { useContactOwner } from "@/components/property/useContactOwner";
import { useShortlistStore } from "@/store/useShortlistStore";
import { useAuthStore } from "@/store/useAuthStore";
import { DEFAULT_PREFS, useSearchStore } from "@/store/useSearchStore";
import { api } from "@/lib/client-api";
import { CITIES, LOCALITY_SEED } from "@/lib/data/geo";
import { AMENITIES, BHK_OPTIONS, FURNISHING_OPTIONS, TENANT_OPTIONS, bhkLabel } from "@/lib/constants";
import type { BHK, Enquiry, Furnishing, Property, SearchAlert, TenantType } from "@/lib/types";
import { cn, formatINR, slugify, timeAgoLong, titleCase, propertyUrl } from "@/lib/utils";

type Tab = "shortlisted" | "contacted" | "alerts" | "compare" | "preferences";
type Sent = Enquiry & { property: Property | null };
type AlertWithCount = SearchAlert & { matchCount: number };

const ENQ_STATUS: Record<Enquiry["status"], string> = {
  sent: "Sent", viewed: "Viewed by Owner", responded: "Owner Responded", visit_scheduled: "Visit Scheduled", closed: "Closed", declined: "Declined by Owner",
};

export function SeekerDashboard({ tab, shortlist, sent, alerts: initialAlerts }: {
  tab: Tab; shortlist: { addedAt: string; property: Property }[]; sent: Sent[]; alerts: AlertWithCount[];
}) {
  const router = useRouter();
  const ids = useShortlistStore((s) => s.ids);
  const authLoaded = useAuthStore((s) => s.loaded);
  const compare = useShortlistStore((s) => s.compare);
  const setCompare = useShortlistStore((s) => s.setCompare);
  const [sort, setSort] = useState<"date" | "rent" | "locality">("date");
  const [contacted, setContacted] = useState(sent);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [alertModal, setAlertModal] = useState<{ open: boolean; editing?: AlertWithCount }>({ open: false });

  // Shortlist reflects the live store (un-hearting removes instantly).
  const saved = useMemo(() => {
    // Until the session store hydrates, trust the server-rendered shortlist.
    const list = authLoaded ? shortlist.filter((s) => ids.includes(s.property.id)) : shortlist;
    return [...list].sort((a, b) =>
      sort === "rent" ? a.property.monthlyRent - b.property.monthlyRent : sort === "locality" ? a.property.locality.localeCompare(b.property.locality) : b.addedAt.localeCompare(a.addedAt));
  }, [shortlist, ids, sort, authLoaded]);

  useEffect(() => {
    // Default the compare picker to the first three shortlisted homes.
    if (compare.length === 0 && saved.length) setCompare(saved.slice(0, 3).map((s) => s.property.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items = [
    { key: "shortlisted", label: "Shortlisted", icon: Heart, href: "?tab=shortlisted", badge: saved.length },
    { key: "contacted", label: "Contacted", icon: MessageSquare, href: "?tab=contacted" },
    { key: "alerts", label: "Search Alerts", icon: Bell, href: "?tab=alerts" },
    { key: "compare", label: "Compare", icon: Scale, href: "?tab=compare" },
    { key: "preferences", label: "Preferences", icon: Settings, href: "?tab=preferences" },
  ];

  async function saveAlert(data: Omit<SearchAlert, "id" | "userId" | "createdAt">, id?: string) {
    try {
      if (id) {
        const r = await api<{ alert: SearchAlert }>(`/api/alerts/${id}`, { method: "PUT", json: data });
        setAlerts((as) => as.map((a) => (a.id === id ? { ...a, ...r.alert } : a)));
      } else {
        const r = await api<{ alert: SearchAlert }>("/api/alerts", { method: "POST", json: data });
        setAlerts((as) => [{ ...r.alert, matchCount: 0 }, ...as]);
      }
      toast(id ? "Alert updated" : "Search alert created 🔔", "success");
      router.refresh();
      return true;
    } catch (e) { toast((e as Error).message, "error"); return false; }
  }

  const compareItems = compare.map((id) => saved.find((s) => s.property.id === id)?.property).filter((p): p is Property => !!p);

  return (
    <div className="container-ff py-6 lg:py-10">
      <h1 className="mb-6 text-2xl lg:text-3xl">My FlatFinder</h1>
      <div className="grid gap-6 xl:grid-cols-[220px_1fr]">
        <aside className="xl:sticky xl:top-24 xl:h-fit"><Sidebar items={items} active={tab} /></aside>
        <div className="min-w-0">
          {tab === "shortlisted" && (
            saved.length === 0 ? (
              <EmptyState illustration="heart" title="No shortlisted homes yet" description="Tap the ♥ on any listing to save it here and compare later." cta={{ label: "Search Flats", href: "/flats-for-rent" }} />
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
                  <p className="text-sm text-text-secondary">{saved.length} saved home{saved.length > 1 ? "s" : ""} • tick ⚖ to compare (max 3)</p>
                  <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-10 rounded-lg border border-border bg-surface px-3 text-sm">
                    <option value="date">Date Added</option><option value="rent">Rent</option><option value="locality">Locality</option>
                  </select>
                </div>
                <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
                  {saved.map((s) => <PropertyCard key={s.property.id} p={s.property} compare />)}
                </div>
                {compare.length >= 2 && (
                  <div className="sticky bottom-20 mt-6 flex items-center justify-between rounded-xl bg-text-primary p-4 text-white shadow-xl lg:bottom-4">
                    <span className="text-sm">{compare.length} properties selected</span>
                    <Link href="?tab=compare" className="btn-accent btn-sm">⚖ Compare now</Link>
                  </div>
                )}
              </>
            )
          )}

          {tab === "contacted" && (
            contacted.length === 0 ? (
              <EmptyState illustration="inbox" title="You haven't contacted any owners yet" description="When you WhatsApp, call or request a visit, it'll be tracked here." cta={{ label: "Search Flats", href: "/flats-for-rent" }} />
            ) : (
              <div className="space-y-4">
                {contacted.filter((e) => e.property).map((e) => (
                  <ContactedRow key={e.id} e={e as Sent & { property: Property }} onRemove={async () => {
                    try {
                      await api(`/api/enquiries/${e.id}/status`, { method: "DELETE" });
                      setContacted((c) => c.filter((x) => x.id !== e.id));
                      toast("Removed", "info");
                    } catch (err) { toast((err as Error).message, "error"); }
                  }} />
                ))}
              </div>
            )
          )}

          {tab === "alerts" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm text-text-secondary">Get notified the moment a matching flat is listed.</p>
                <button onClick={() => setAlertModal({ open: true })} className="btn-primary btn-sm">+ Create alert</button>
              </div>
              {alerts.length === 0 ? (
                <EmptyState illustration="bell" title="No search alerts" description="Create an alert and we'll notify you via Email, Push or WhatsApp." />
              ) : alerts.map((a) => (
                <AlertCard key={a.id} a={a} matches={a.matchCount}
                  onEdit={() => setAlertModal({ open: true, editing: a })}
                  onTogglePause={() => void saveAlert({ ...a, isActive: !a.isActive }, a.id)}
                  onChannels={(channels) => void saveAlert({ ...a, channels }, a.id)}
                  onDelete={async () => {
                    if (!confirm("Delete this alert?")) return;
                    await api(`/api/alerts/${a.id}`, { method: "DELETE" });
                    setAlerts((as) => as.filter((x) => x.id !== a.id));
                    toast("Alert deleted", "info");
                  }}
                />
              ))}
            </div>
          )}

          {tab === "compare" && (
            saved.length < 2 ? (
              <EmptyState illustration="chart" title="Shortlist at least 2 homes to compare" description="Compare rent, deposit, amenities and more side by side." cta={{ label: "Search Flats", href: "/flats-for-rent" }} />
            ) : (
              <div className="space-y-4">
                <div className="grid gap-3 md:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <Select key={i} aria-label={`Property ${i + 1}`} value={compare[i] ?? ""} placeholder="Select property"
                      options={saved.map((s) => ({ value: s.property.id, label: `${bhkLabel(s.property.bhkType)}, ${titleCase(s.property.locality)} — ${formatINR(s.property.monthlyRent)}` }))}
                      onChange={(v) => { const next = [...compare]; next[i] = v; setCompare(next.filter((x, k) => x && next.indexOf(x) === k)); }} />
                  ))}
                </div>
                {compareItems.length >= 1 ? <CompareContact items={compareItems} /> : null}
              </div>
            )
          )}

          {tab === "preferences" && <Preferences />}
        </div>
      </div>
      <AlertModal state={alertModal} onClose={() => setAlertModal({ open: false })} onSave={saveAlert} />
    </div>
  );
}

function ContactedRow({ e, onRemove }: { e: Sent & { property: Property }; onRemove: () => void }) {
  const c = useContactOwner(e.property);
  const [visit, setVisit] = useState(false);
  const p = e.property;
  return (
    <article className="card flex flex-col gap-4 p-4 md:flex-row">
      <Link href={propertyUrl(p)} className="shrink-0"><SmartImage src={p.photos[0]?.url} alt="" className="h-28 w-full rounded-lg md:w-40" /></Link>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link href={propertyUrl(p)} className="font-semibold hover:text-primary">{bhkLabel(p.bhkType)}, {titleCase(p.locality)}</Link>
          <Badge variant={e.status === "responded" || e.status === "visit_scheduled" ? "active" : e.status === "declined" ? "rejected" : "new"} icon={false}>{ENQ_STATUS[e.status]}</Badge>
        </div>
        <div className="text-sm font-semibold tabular-nums text-primary">{formatINR(p.monthlyRent)}/mo</div>
        <div className="mt-1 text-xs text-text-muted">Contacted via {e.channel} • {timeAgoLong(e.createdAt)}</div>
        {e.visitDate && <div className="mt-1 text-sm text-primary">🗓️ Visit {new Date(e.visitDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} {e.visitTime}</div>}
        <div className="mt-3 flex flex-wrap gap-1">
          <button onClick={c.whatsapp} className="btn-ghost btn-sm">💬 Re-message</button>
          <button onClick={() => setVisit(true)} className="btn-ghost btn-sm">📅 Schedule Visit</button>
          <button onClick={onRemove} className="btn-ghost btn-sm text-error hover:bg-error-light">Remove</button>
        </div>
      </div>
      <ScheduleVisitModal open={visit} onClose={() => setVisit(false)} onConfirm={c.scheduleVisit} />
    </article>
  );
}

function CompareContact({ items }: { items: Property[] }) {
  return <CompareTable items={items} action={(p) => <ContactButton p={p} />} />;
}

function ContactButton({ p }: { p: Property }) {
  const c = useContactOwner(p);
  return <button onClick={c.whatsapp} disabled={c.busy} className="btn-primary btn-sm w-full">Contact Owner</button>;
}

function AlertModal({ state, onClose, onSave }: {
  state: { open: boolean; editing?: AlertWithCount }; onClose: () => void;
  onSave: (d: Omit<SearchAlert, "id" | "userId" | "createdAt">, id?: string) => Promise<boolean>;
}) {
  const blank = { city: "bangalore", localities: [] as string[], bhkTypes: [] as BHK[], minBudget: null as number | null, maxBudget: null as number | null, furnishing: [] as Furnishing[], isActive: true, channels: { email: true, push: true, whatsapp: false } };
  const [d, setD] = useState(blank);
  useEffect(() => {
    if (state.open) setD(state.editing ? { ...blank, ...state.editing } : blank);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.open, state.editing]);
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <Modal open={state.open} onClose={onClose} title={state.editing ? "Edit Search Alert" : "Create Search Alert"}>
      <form onSubmit={async (e) => { e.preventDefault(); if (await onSave(d, state.editing?.id)) onClose(); }} className="space-y-4">
        <div>
          <label className="label" htmlFor="ac">City</label>
          <Select id="ac" value={d.city} onChange={(v) => setD({ ...d, city: v, localities: [] })} options={CITIES.map((c) => ({ value: c.slug, label: c.name }))} />
        </div>
        <div>
          <div className="label">Localities</div>
          <div className="flex flex-wrap gap-1.5">
            {LOCALITY_SEED[d.city].map(([n]) => { const s = slugify(n); return <button type="button" key={s} onClick={() => setD({ ...d, localities: toggle(d.localities, s) })} className={cn("chip px-2.5 py-1 text-xs", d.localities.includes(s) && "chip-selected")}>{n}</button>; })}
          </div>
        </div>
        <div>
          <div className="label">BHK</div>
          <div className="flex flex-wrap gap-1.5">{BHK_OPTIONS.map((b) => <button type="button" key={b.value} onClick={() => setD({ ...d, bhkTypes: toggle(d.bhkTypes, b.value) })} className={cn("chip px-2.5 py-1 text-xs", d.bhkTypes.includes(b.value) && "chip-selected")}>{b.label}</button>)}</div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label" htmlFor="amin">Min budget (₹)</label><input id="amin" inputMode="numeric" className="input" value={d.minBudget ?? ""} onChange={(e) => setD({ ...d, minBudget: Number(e.target.value.replace(/\D/g, "")) || null })} /></div>
          <div><label className="label" htmlFor="amax">Max budget (₹)</label><input id="amax" inputMode="numeric" className="input" value={d.maxBudget ?? ""} onChange={(e) => setD({ ...d, maxBudget: Number(e.target.value.replace(/\D/g, "")) || null })} /></div>
        </div>
        <div>
          <div className="label">Furnishing</div>
          <div className="flex flex-wrap gap-1.5">{FURNISHING_OPTIONS.map((f) => <button type="button" key={f.value} onClick={() => setD({ ...d, furnishing: toggle(d.furnishing, f.value) })} className={cn("chip px-2.5 py-1 text-xs", d.furnishing.includes(f.value) && "chip-selected")}>{f.label}</button>)}</div>
        </div>
        <div>
          <div className="label">Notify me via</div>
          <div className="flex gap-4">
            {(["email", "push", "whatsapp"] as const).map((ch) => <Checkbox key={ch} label={ch === "whatsapp" ? "WhatsApp" : ch[0].toUpperCase() + ch.slice(1)} checked={d.channels[ch]} onChange={() => setD({ ...d, channels: { ...d.channels, [ch]: !d.channels[ch] } })} />)}
          </div>
        </div>
        <button className="btn-primary w-full">{state.editing ? "Save alert" : "Create alert"}</button>
      </form>
    </Modal>
  );
}

function Preferences() {
  const prefs = useSearchStore((s) => s.prefs);
  const setPrefs = useSearchStore((s) => s.setPrefs);
  const [d, setD] = useState(prefs);
  useEffect(() => setD(prefs), [prefs]);
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const cityLocs = d.cities.flatMap((c) => LOCALITY_SEED[c]?.map(([n]) => ({ city: c, name: n, slug: slugify(n) })) ?? []);
  return (
    <form onSubmit={(e) => { e.preventDefault(); setPrefs(d); toast("Preferences saved — we'll use them to prefill your searches", "success"); }} className="space-y-6 rounded-xl border border-border bg-surface p-5 lg:p-6">
      <div>
        <h2 className="text-lg lg:text-xl">Default search preferences</h2>
        <p className="text-sm text-text-secondary">These prefill the search page when you visit.</p>
      </div>
      <div>
        <div className="label">Preferred cities</div>
        <div className="flex flex-wrap gap-2">{CITIES.map((c) => <button type="button" key={c.slug} onClick={() => setD({ ...d, cities: toggle(d.cities, c.slug) })} className={cn("chip", d.cities.includes(c.slug) && "chip-selected")}>{c.name}</button>)}</div>
      </div>
      {cityLocs.length > 0 && (
        <div>
          <div className="label">Preferred localities</div>
          <div className="flex flex-wrap gap-1.5">{cityLocs.map((l) => <button type="button" key={`${l.city}-${l.slug}`} onClick={() => setD({ ...d, localities: toggle(d.localities, l.slug) })} className={cn("chip px-2.5 py-1 text-xs", d.localities.includes(l.slug) && "chip-selected")}>{l.name}</button>)}</div>
        </div>
      )}
      <div>
        <div className="label">BHK types</div>
        <div className="flex flex-wrap gap-2">{BHK_OPTIONS.map((b) => <button type="button" key={b.value} onClick={() => setD({ ...d, bhk: toggle(d.bhk, b.value) })} className={cn("chip", d.bhk.includes(b.value) && "chip-selected")}>{b.label}</button>)}</div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <div><label className="label" htmlFor="pmin">Min budget (₹)</label><input id="pmin" inputMode="numeric" className="input" value={d.minRent ?? ""} onChange={(e) => setD({ ...d, minRent: Number(e.target.value.replace(/\D/g, "")) || null })} /></div>
        <div><label className="label" htmlFor="pmax">Max budget (₹)</label><input id="pmax" inputMode="numeric" className="input" value={d.maxRent ?? ""} onChange={(e) => setD({ ...d, maxRent: Number(e.target.value.replace(/\D/g, "")) || null })} /></div>
      </div>
      <div>
        <div className="label">Furnishing</div>
        <div className="flex flex-wrap gap-2">{FURNISHING_OPTIONS.map((f) => <button type="button" key={f.value} onClick={() => setD({ ...d, furnishing: toggle(d.furnishing, f.value) })} className={cn("chip", d.furnishing.includes(f.value) && "chip-selected")}>{f.label}</button>)}</div>
      </div>
      <div>
        <label className="label" htmlFor="ptenant">Tenant type</label>
        <Select id="ptenant" value={d.tenant ?? ""} placeholder="Select" onChange={(v) => setD({ ...d, tenant: (v || null) as TenantType | null })} options={TENANT_OPTIONS} />
      </div>
      <div>
        <div className="label">Amenity must-haves</div>
        <div className="flex flex-wrap gap-2">{AMENITIES.slice(0, 10).map((a) => <button type="button" key={a.value} onClick={() => setD({ ...d, amenities: toggle(d.amenities, a.value) })} className={cn("chip", d.amenities.includes(a.value) && "chip-selected")}>{a.label}</button>)}</div>
      </div>
      <div className="flex gap-3">
        <button className="btn-primary">Save preferences</button>
        <button type="button" onClick={() => { setD(DEFAULT_PREFS); setPrefs(DEFAULT_PREFS); }} className="btn-secondary">Reset</button>
      </div>
    </form>
  );
}
