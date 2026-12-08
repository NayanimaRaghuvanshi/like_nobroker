"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertTriangle, BarChart3, CalendarCheck, CreditCard, Eye, Home, Inbox, MessageSquare, Plus, TrendingUp } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { StatCard } from "./StatCard";
import { ListingCard } from "./ListingCard";
import { EnquiryCard, type OwnerEnquiry } from "./EnquiryCard";
import { ScheduleVisitModal } from "./ScheduleVisitModal";
import { VisitSchedule, localDay } from "./VisitSchedule";
import { EmptyState } from "@/components/shared/EmptyState";
import { Modal } from "@/components/shared/Modal";
import { toast } from "@/components/shared/Toast";
import { api, ApiError } from "@/lib/client-api";
import { dailySeries, seedFromId } from "@/lib/analytics";
import { OWNER_PLANS, bhkLabel } from "@/lib/constants";
import type { Enquiry, Property } from "@/lib/types";
import { cn, formatDate, formatINR, formatNumber, titleCase } from "@/lib/utils";

// Recharts is heavy — only load it when the Analytics tab is opened.
const ViewsEnquiriesChart = dynamic(() => import("./AnalyticsChart").then((m) => m.ViewsEnquiriesChart), { ssr: false, loading: () => <div className="skeleton h-[280px]" /> });
const SourcesPie = dynamic(() => import("./AnalyticsChart").then((m) => m.SourcesPie), { ssr: false, loading: () => <div className="skeleton h-[280px]" /> });

type Tab = "listings" | "visits" | "enquiries" | "analytics" | "billing";

export function OwnerDashboard({ tab, initialListings, initialEnquiries, plan, name, storageWarning }: {
  tab: Tab; initialListings: Property[]; initialEnquiries: OwnerEnquiry[]; plan: string; name: string; storageWarning?: boolean;
}) {
  const router = useRouter();
  const [listings, setListings] = useState(initialListings);
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [filter, setFilter] = useState<"all" | "new" | "responded" | "visit" | "closed">("all");
  const [scheduling, setScheduling] = useState<OwnerEnquiry | null>(null);
  const [editing, setEditing] = useState<Property | null>(null);
  const [range, setRange] = useState<7 | 30 | 90>(30);
  const [focus, setFocus] = useState<string | "all">("all");

  const items = [
    { key: "listings", label: "My Listings", icon: Home, href: "?tab=listings" },
    { key: "visits", label: "Visit Schedule", icon: CalendarCheck, href: "?tab=visits", badge: enquiries.filter((e) => e.visitDate && e.visitDate >= localDay() && !["closed", "declined"].includes(e.status)).length },
    { key: "enquiries", label: "Enquiries", icon: Inbox, href: "?tab=enquiries", badge: enquiries.filter((e) => e.status === "sent").length },
    { key: "analytics", label: "Analytics", icon: BarChart3, href: "?tab=analytics" },
    { key: "billing", label: "Plans & Billing", icon: CreditCard, href: "?tab=billing" },
  ];

  async function updateListing(p: Property, data: Partial<Property>, msg: string) {
    try {
      const r = await api<{ property: Property }>(`/api/properties/${p.id}`, { method: "PUT", json: data });
      setListings((ls) => ls.map((x) => (x.id === p.id ? r.property : x)));
      toast(msg, "success");
    } catch (e) { toast((e as Error).message, "error"); }
  }

  async function boost(p: Property) {
    try {
      const r = await api<{ property: Property }>(`/api/properties/${p.id}/boost`, { method: "POST" });
      setListings((ls) => ls.map((x) => (x.id === p.id ? r.property : x)));
      toast("Listing boosted ⚡ — it will appear at the top of results", "success");
    } catch (e) {
      if (e instanceof ApiError && e.status === 402) { toast("Boost is available on Premium plans", "info"); router.push("/dashboard/owner?tab=billing"); }
      else toast((e as Error).message, "error");
    }
  }

  async function setStatus(e: OwnerEnquiry, status: Enquiry["status"], visit?: { visitDate: string; visitTime: string }) {
    try {
      const r = await api<{ enquiry: Enquiry }>(`/api/enquiries/${e.id}/status`, { method: "PUT", json: { status, ...visit } });
      setEnquiries((list) => list.map((x) => (x.id === e.id ? { ...x, ...r.enquiry } : x)));
      if (status === "declined") toast("Enquiry declined", "info");
      if (status === "visit_scheduled") toast("Visit scheduled — the seeker has been notified", "success");
      if (status === "responded" && e.visitDate) toast("Visit confirmed", "success");
      if (status === "closed") toast("Marked as done", "success");
      return true;
    } catch (err) { toast((err as Error).message, "error"); return false; }
  }

  const totals = useMemo(() => ({
    total: listings.length,
    active: listings.filter((l) => l.status === "active").length,
    views: listings.reduce((s, l) => s + l.viewCount, 0),
    enquiries: listings.reduce((s, l) => s + l.enquiryCount, 0),
    shortlists: listings.reduce((s, l) => s + l.shortlistCount, 0),
  }), [listings]);

  const series = useMemo(() => {
    const src = focus === "all" ? listings : listings.filter((l) => l.id === focus);
    const per = src.map((l) => dailySeries(seedFromId(l.id), range, l.viewCount, l.enquiryCount));
    return per[0]?.map((d, i) => ({
      date: d.date,
      views: per.reduce((s, x) => s + x[i].views, 0),
      enquiries: per.reduce((s, x) => s + x[i].enquiries, 0),
      shortlists: per.reduce((s, x) => s + x[i].shortlists, 0),
    })) ?? [];
  }, [listings, range, focus]);
  const sum = (k: "views" | "enquiries" | "shortlists") => series.reduce((s, d) => s + d[k], 0);

  const filtered = enquiries.filter((e) =>
    filter === "all" ? true : filter === "new" ? e.status === "sent" || e.status === "viewed" : filter === "responded" ? e.status === "responded" : filter === "visit" ? e.status === "visit_scheduled" : ["closed", "declined"].includes(e.status));

  const currentPlan = OWNER_PLANS.find((p) => p.id === plan) ?? OWNER_PLANS[0];
  const listingLimit = currentPlan.features.Listings === "Unlimited" ? Infinity : Number(currentPlan.features.Listings);

  return (
    <div className="container-ff py-6 lg:py-10">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl">Owner Dashboard</h1>
          <p className="text-sm text-text-secondary">Welcome back, {name.split(" ")[0]} 👋</p>
        </div>
        <Link href="/post-property" className="btn-primary"><Plus className="h-4 w-4" /> Post New Property</Link>
      </div>
      {storageWarning && (
        <div className="mb-6 flex gap-3 rounded-xl border border-warning/40 bg-warning-light p-4 text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 text-warning" />
          <div>
            <b>Admin notice: shared storage isn&apos;t connected.</b> On Vercel, listings, accounts and visit requests are kept in temporary memory and can
            disappear or be missing from this page. In Vercel open <b>Storage → Create Database → Upstash for Redis</b>, connect it to this project, then redeploy.
          </div>
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-[220px_1fr]">
        <aside className="xl:sticky xl:top-24 xl:h-fit"><Sidebar items={items} active={tab} /></aside>
        <div className="min-w-0">
          {tab === "listings" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <StatCard label="Total Listings" value={totals.total} icon={<Home className="h-4 w-4" />} />
                <StatCard label="Active" value={totals.active} icon={<TrendingUp className="h-4 w-4" />} />
                <StatCard label="Total Views" value={formatNumber(totals.views)} icon={<Eye className="h-4 w-4" />} />
                <StatCard label="Total Enquiries" value={formatNumber(totals.enquiries)} icon={<MessageSquare className="h-4 w-4" />} />
              </div>
              {listings.length === 0 ? (
                <EmptyState illustration="home" title="No listings yet" description="Post your first property for free and start receiving enquiries from verified tenants." cta={{ label: "Post Property — Free", href: "/post-property" }} />
              ) : (
                <div className="space-y-4">
                  {listings.map((p) => (
                    <ListingCard key={p.id} p={p}
                      onEdit={() => setEditing(p)}
                      onToggle={() => updateListing(p, { status: p.status === "active" ? "deactivated" : "active" }, p.status === "active" ? "Listing deactivated" : "Listing is live again")}
                      onRented={() => updateListing(p, { status: "rented" }, "Congrats on renting out your property! 🎉")}
                      onBoost={() => boost(p)}
                      onAnalytics={() => { setFocus(p.id); router.push("?tab=analytics", { scroll: false }); }}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "visits" && (
            <VisitSchedule enquiries={enquiries} onStatus={(e, s) => void setStatus(e, s)} onReschedule={(e) => setScheduling(e)} />
          )}

          {tab === "enquiries" && (
            <div className="space-y-4">
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar md:mx-0 md:px-0">
                {([["all", "All"], ["new", "New"], ["responded", "Responded"], ["visit", "Visit Scheduled"], ["closed", "Closed"]] as const).map(([k, l]) => (
                  <button key={k} onClick={() => setFilter(k)} className={cn("chip shrink-0", filter === k && "chip-selected")}>{l}</button>
                ))}
              </div>
              {filtered.length === 0 ? (
                <EmptyState illustration="inbox" title="No enquiries here" description="When seekers contact you about your listings, they'll show up here." />
              ) : filtered.map((e) => (
                <EnquiryCard key={e.id} e={e} onStatus={(s) => void setStatus(e, s)} onSchedule={() => setScheduling(e)} />
              ))}
            </div>
          )}

          {tab === "analytics" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                {([7, 30, 90] as const).map((d) => (
                  <button key={d} onClick={() => setRange(d)} className={cn("chip", range === d && "chip-selected")}>Last {d} days</button>
                ))}
                <select aria-label="Listing" value={focus} onChange={(e) => setFocus(e.target.value)} className="ml-auto h-10 rounded-lg border border-border bg-surface px-3 text-sm">
                  <option value="all">All listings</option>
                  {listings.map((l) => <option key={l.id} value={l.id}>{bhkLabel(l.bhkType)}, {titleCase(l.locality)}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <StatCard label="Views" value={formatNumber(sum("views"))} />
                <StatCard label="Enquiries" value={formatNumber(sum("enquiries"))} />
                <StatCard label="Shortlists" value={formatNumber(sum("shortlists"))} />
                <StatCard label="Contact Rate" value={`${sum("views") ? ((sum("enquiries") / sum("views")) * 100).toFixed(1) : "0.0"}%`} />
              </div>
              <div className="grid gap-6 2xl:grid-cols-[1fr_360px]">
                <div className="rounded-xl border border-border bg-surface p-5"><h2 className="mb-4 text-lg lg:text-lg">Views &amp; Enquiries</h2><ViewsEnquiriesChart data={series} /></div>
                <div className="rounded-xl border border-border bg-surface p-5"><h2 className="mb-4 text-lg lg:text-lg">Enquiry Sources</h2>
                  <SourcesPie data={[{ name: "Search", value: 52 }, { name: "Locality Page", value: 21 }, { name: "Direct", value: 15 }, { name: "Similar Properties", value: 12 }]} />
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                <table className="w-full min-w-[520px] text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-text-secondary">
                    <tr><th className="px-4 py-3">Listing</th><th className="px-4 py-3 text-right">Views</th><th className="px-4 py-3 text-right">Enquiries</th><th className="px-4 py-3 text-right">Conversion</th></tr>
                  </thead>
                  <tbody>
                    {listings.map((l) => (
                      <tr key={l.id} className="border-t border-border">
                        <td className="px-4 py-3 font-medium">{bhkLabel(l.bhkType)}, {titleCase(l.locality)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatNumber(l.viewCount)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{l.enquiryCount}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{l.viewCount ? ((l.enquiryCount / l.viewCount) * 100).toFixed(1) : "0.0"}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "billing" && (
            <div className="space-y-6">
              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm text-text-secondary">Current plan</div>
                    <div className="font-heading text-2xl font-semibold">{currentPlan.name} {currentPlan.monthly > 0 && <span className="text-base font-medium text-text-secondary">· {formatINR(currentPlan.monthly)}/mo</span>}</div>
                  </div>
                  <Link href="/pricing/owners" className="btn-accent">Upgrade Plan</Link>
                </div>
                <div className="mt-5">
                  <div className="mb-1 flex justify-between text-sm"><span>Active listings</span><span className="tabular-nums">{totals.active} / {Number.isFinite(listingLimit) ? listingLimit : "∞"}</span></div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-primary-light">
                    <div className={cn("h-full rounded-full", totals.active >= listingLimit ? "bg-warning" : "bg-primary")} style={{ width: `${Number.isFinite(listingLimit) ? Math.min(100, (totals.active / listingLimit) * 100) : 10}%` }} />
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="bg-slate-50 text-left"><th className="px-4 py-3">Feature</th>{OWNER_PLANS.map((p) => <th key={p.id} className={cn("px-4 py-3 text-center", p.id === plan && "text-primary")}>{p.name}{p.id === plan && " (current)"}</th>)}</tr></thead>
                  <tbody>
                    {Object.keys(OWNER_PLANS[0].features).map((f) => (
                      <tr key={f} className="border-t border-border">
                        <td className="px-4 py-2.5 text-text-secondary">{f}</td>
                        {OWNER_PLANS.map((p) => {
                          const v = (p.features as Record<string, string | boolean>)[f];
                          return <td key={p.id} className="px-4 py-2.5 text-center">{v === true ? "✅" : v === false ? "❌" : v}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="rounded-xl border border-border bg-surface p-5">
                <h2 className="mb-3 text-lg lg:text-lg">Billing History</h2>
                {plan === "free" ? <p className="text-sm text-text-secondary">No payments yet — you&apos;re on the Free plan.</p> : (
                  <table className="w-full text-sm">
                    <thead className="text-left text-xs uppercase text-text-secondary"><tr><th className="py-2">Date</th><th>Plan</th><th className="text-right">Amount</th><th className="text-right">Status</th></tr></thead>
                    <tbody>
                      {[0, 1, 2].map((m) => (
                        <tr key={m} className="border-t border-border">
                          <td className="py-2.5">{formatDate(new Date(Date.now() - m * 30 * 86400000).toISOString())}</td>
                          <td>{currentPlan.name} (Monthly)</td>
                          <td className="text-right tabular-nums">{formatINR(currentPlan.monthly)}</td>
                          <td className="text-right text-success">Paid</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <ScheduleVisitModal open={!!scheduling} onClose={() => setScheduling(null)} title={`Schedule visit with ${scheduling?.seeker?.name ?? "seeker"}`}
        onConfirm={(visitDate, visitTime) => scheduling ? setStatus(scheduling, "visit_scheduled", { visitDate, visitTime }) : Promise.resolve(false)} />
      <EditListingModal p={editing} onClose={() => setEditing(null)} onSave={(p, d) => updateListing(p, d, "Listing updated")} />
    </div>
  );
}

function EditListingModal({ p, onClose, onSave }: { p: Property | null; onClose: () => void; onSave: (p: Property, d: Partial<Property>) => Promise<void> }) {
  const [rent, setRent] = useState("");
  const [maint, setMaint] = useState("");
  const [desc, setDesc] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);
  if (p && p.id !== lastId) { setLastId(p.id); setRent(String(p.monthlyRent)); setMaint(String(p.maintenance)); setDesc(p.description ?? ""); }
  return (
    <Modal open={!!p} onClose={onClose} title="Edit Listing">
      {p && (
        <form onSubmit={async (e) => { e.preventDefault(); if (Number(rent) < 1000) return toast("Rent must be at least ₹1,000", "error"); await onSave(p, { monthlyRent: Number(rent), maintenance: Number(maint) || 0, description: desc }); onClose(); }} className="space-y-4">
          <div><label className="label" htmlFor="er">Monthly Rent (₹)</label><input id="er" inputMode="numeric" className="input" value={rent} onChange={(e) => setRent(e.target.value.replace(/\D/g, ""))} /></div>
          <div><label className="label" htmlFor="em">Maintenance (₹)</label><input id="em" inputMode="numeric" className="input" value={maint} onChange={(e) => setMaint(e.target.value.replace(/\D/g, ""))} /></div>
          <div><label className="label" htmlFor="ed">Description</label><textarea id="ed" rows={4} maxLength={500} className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /><p className="helper text-right">{desc.length}/500</p></div>
          <button className="btn-primary w-full">Save changes</button>
        </form>
      )}
    </Modal>
  );
}
