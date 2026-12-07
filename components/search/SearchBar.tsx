"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BedDouble, ChevronDown, Home, Search, SlidersHorizontal, Users } from "lucide-react";
import { LocalityAutocomplete } from "./LocalityAutocomplete";
import { Popover } from "@/components/ui/Popover";
import { Checkbox } from "@/components/ui/Checkbox";
import { CITIES } from "@/lib/data/geo";
import { BHK_OPTIONS, bhkLabel } from "@/lib/constants";
import { useSearchStore } from "@/store/useSearchStore";
import type { BHK } from "@/lib/types";
import { cn, formatINRShort } from "@/lib/utils";

type Tab = "rent" | "pg" | "flatmate";

export interface SearchBarProps {
  variant?: "hero" | "compact" | "mobile-overlay";
  initial?: { city?: string; locality?: string; localityName?: string; bhk?: BHK[]; minRent?: number; maxRent?: number };
  /** Extra query string (current filters) preserved by the compact bar. */
  preserveQuery?: string;
  onMoreFilters?: () => void;
  filterCount?: number;
}

function CityPicker({ value, onChange, large }: { value: string; onChange: (c: string) => void; large?: boolean }) {
  const [q, setQ] = useState("");
  const name = CITIES.find((c) => c.slug === value)?.name ?? "Select City";
  return (
    <Popover
      className="w-full"
      trigger={(open, toggle) => (
        <button type="button" onClick={toggle} aria-haspopup="listbox" aria-expanded={open} className={cn("input flex items-center justify-between gap-2 text-left", large && "border-0 bg-transparent focus:ring-0", value ? "" : "text-text-muted")}>
          <span className="truncate">{name}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-text-secondary" />
        </button>
      )}
    >
      {(close) => (
        <div role="listbox">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city" className="input mb-1 py-2 text-sm" />
          {CITIES.filter((c) => c.name.toLowerCase().includes(q.toLowerCase())).map((c) => (
            <button type="button" role="option" aria-selected={c.slug === value} key={c.slug} onClick={() => { onChange(c.slug); close(); }} className={cn("block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-primary-light", c.slug === value && "font-semibold text-primary")}>
              {c.name}
            </button>
          ))}
          <div className="mt-1 border-t border-border px-3 pt-2 text-xs text-text-muted">Other — more cities coming soon</div>
        </div>
      )}
    </Popover>
  );
}

function BhkPicker({ value, onChange, large }: { value: BHK[]; onChange: (v: BHK[]) => void; large?: boolean }) {
  const label = value.length === 0 ? "All BHK Types" : value.length <= 2 ? value.map(bhkLabel).join(", ") : `${value.length} BHK types`;
  return (
    <Popover
      className="w-full"
      trigger={(open, toggle) => (
        <button type="button" onClick={toggle} aria-expanded={open} className={cn("input flex items-center justify-between gap-2 text-left", large && "border-0 bg-transparent focus:ring-0", !value.length && "text-text-muted")}>
          <span className="truncate">{label}</span>
          <ChevronDown className="h-4 w-4 shrink-0 text-text-secondary" />
        </button>
      )}
    >
      {() => (
        <div className="px-1">
          {BHK_OPTIONS.map((o) => (
            <Checkbox key={o.value} label={o.label} checked={value.includes(o.value)} onChange={() => onChange(value.includes(o.value) ? value.filter((v) => v !== o.value) : [...value, o.value])} />
          ))}
          {value.length > 0 && <button type="button" onClick={() => onChange([])} className="mt-1 px-1 text-xs font-medium text-primary">Clear</button>}
        </div>
      )}
    </Popover>
  );
}

function BudgetPicker({ min, max, onChange }: { min?: number; max?: number; onChange: (min?: number, max?: number) => void }) {
  const label = min || max ? `${min ? formatINRShort(min) : "₹0"} – ${max ? formatINRShort(max) : "Any"}` : "Budget";
  const presets: [number | undefined, number | undefined][] = [[undefined, 10000], [10000, 15000], [15000, 20000], [20000, 30000], [30000, 50000], [50000, undefined]];
  return (
    <Popover
      trigger={(open, toggle) => (
        <button type="button" onClick={toggle} aria-expanded={open} className={cn("input flex items-center justify-between gap-2 whitespace-nowrap text-left", !(min || max) && "text-text-muted")}>
          {label} <ChevronDown className="h-4 w-4 text-text-secondary" />
        </button>
      )}
    >
      {(close) => (
        <div className="w-64 p-1">
          <div className="flex gap-2">
            <input type="number" placeholder="Min ₹" defaultValue={min} onBlur={(e) => onChange(Number(e.target.value) || undefined, max)} className="input px-3 py-2 text-sm" />
            <input type="number" placeholder="Max ₹" defaultValue={max} onBlur={(e) => onChange(min, Number(e.target.value) || undefined)} className="input px-3 py-2 text-sm" />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {presets.map(([a, b]) => (
              <button type="button" key={`${a}-${b}`} onClick={() => { onChange(a, b); close(); }} className="chip px-2.5 py-1 text-xs">
                {a ? formatINRShort(a) : "< "}{a && b ? "–" : ""}{b ? formatINRShort(b) : "+"}
              </button>
            ))}
          </div>
        </div>
      )}
    </Popover>
  );
}

export function SearchBar({ variant = "hero", initial, preserveQuery, onMoreFilters, filterCount = 0 }: SearchBarProps) {
  const router = useRouter();
  const storeCity = useSearchStore((s) => s.city);
  const setStoreCity = useSearchStore((s) => s.setCity);
  const [tab, setTab] = useState<Tab>("rent");
  const [city, setCity] = useState(initial?.city ?? "");
  const [locality, setLocality] = useState<{ slug: string; name: string } | null>(
    initial?.locality ? { slug: initial.locality, name: initial.localityName ?? initial.locality } : null,
  );
  const [bhk, setBhk] = useState<BHK[]>(initial?.bhk ?? []);
  const [budget, setBudget] = useState<[number | undefined, number | undefined]>([initial?.minRent, initial?.maxRent]);
  const [gender, setGender] = useState("");
  const [sharing, setSharing] = useState("");
  const [fmBudget, setFmBudget] = useState("");

  // Default the hero city to the last-used city (persisted), not to an SSR guess.
  useEffect(() => { if (!initial?.city) setCity(storeCity); }, [initial?.city, storeCity]);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const c = city || storeCity || "bangalore";
    setStoreCity(c);
    if (tab === "pg") {
      const q = new URLSearchParams({ ...(locality ? { locality: locality.slug } : {}), ...(gender ? { gender } : {}), ...(sharing ? { sharing } : {}) });
      return router.push(`/pg-hostel/${c}${q.size ? `?${q}` : ""}`);
    }
    if (tab === "flatmate") {
      const q = new URLSearchParams({ ...(locality ? { locality: locality.slug } : {}), ...(gender ? { gender } : {}), ...(fmBudget ? { budget: fmBudget } : {}) });
      return router.push(`/flatmates/${c}${q.size ? `?${q}` : ""}`);
    }
    const q = new URLSearchParams(preserveQuery ?? "");
    q.delete("page");
    if (bhk.length) q.set("bhk", bhk.join(",")); else q.delete("bhk");
    if (budget[0]) q.set("minRent", String(budget[0])); else q.delete("minRent");
    if (budget[1]) q.set("maxRent", String(budget[1])); else q.delete("maxRent");
    const path = `/flats-for-rent/${c}${locality ? `/${locality.slug}` : ""}`;
    router.push(`${path}${q.size ? `?${q}` : ""}`);
  }

  const onPickLocality = (l: { slug: string; name: string; city: string }) => {
    setLocality({ slug: l.slug, name: l.name });
    if (l.city !== city) setCity(l.city);
  };

  if (variant === "compact") {
    return (
      <form onSubmit={submit} className="flex items-center gap-2">
        <div className="w-36 shrink-0 md:w-40"><CityPicker value={city} onChange={(c) => { setCity(c); setLocality(null); }} /></div>
        <LocalityAutocomplete city={city} value={locality?.name ?? ""} onSelect={onPickLocality} onTextChange={(t) => !t && setLocality(null)} className="min-w-0 flex-1" inputClassName="py-2.5" />
        <div className="hidden w-44 shrink-0 xl:block"><BhkPicker value={bhk} onChange={setBhk} /></div>
        <div className="hidden shrink-0 xl:block"><BudgetPicker min={budget[0]} max={budget[1]} onChange={(a, b) => setBudget([a, b])} /></div>
        {onMoreFilters && (
          <button type="button" onClick={onMoreFilters} className="btn-secondary relative hidden px-4 py-2.5 lg:inline-flex xl:hidden">
            <SlidersHorizontal className="h-4 w-4" /> More Filters
            {filterCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] text-white">{filterCount}</span>}
          </button>
        )}
        <button type="submit" className="btn-primary shrink-0 px-4 py-2.5" aria-label="Search"><Search className="h-4 w-4" /><span className="hidden md:inline">Search</span></button>
      </form>
    );
  }

  const tabs: { key: Tab; label: string; Icon: typeof Home }[] = [
    { key: "rent", label: "Rent", Icon: Home },
    { key: "pg", label: "PG/Hostel", Icon: BedDouble },
    { key: "flatmate", label: "Flatmate", Icon: Users },
  ];

  return (
    <form onSubmit={submit} className={cn("w-full rounded-2xl bg-surface p-2 shadow-xl", variant === "hero" && "mx-auto max-w-3xl")}>
      <div className="flex gap-1 px-2 pb-2 pt-1" role="tablist">
        {tabs.map(({ key, label, Icon }) => (
          <button type="button" role="tab" aria-selected={tab === key} key={key} onClick={() => setTab(key)} className={cn("flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors", tab === key ? "bg-primary text-white" : "text-text-secondary hover:text-primary")}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-0 md:rounded-xl md:border md:border-border">
        <div className="md:w-40 md:shrink-0 md:border-r md:border-border"><CityPicker value={city} onChange={(c) => { setCity(c); setLocality(null); }} large /></div>
        <LocalityAutocomplete city={city} value={locality?.name ?? ""} onSelect={onPickLocality} onTextChange={(t) => !t && setLocality(null)} className="flex-1 md:border-r md:border-border" inputClassName="md:border-0 md:focus:ring-0" />
        {tab === "rent" && <div className="md:w-44 md:shrink-0"><BhkPicker value={bhk} onChange={setBhk} large /></div>}
        {tab === "pg" && (
          <div className="flex gap-2 md:gap-0">
            <select aria-label="Gender" value={gender} onChange={(e) => setGender(e.target.value)} className="input md:w-28 md:border-0 md:border-r md:rounded-none md:focus:ring-0">
              <option value="">Gender</option><option value="male">Male</option><option value="female">Female</option><option value="unisex">Unisex</option>
            </select>
            <select aria-label="Sharing" value={sharing} onChange={(e) => setSharing(e.target.value)} className="input md:w-28 md:border-0 md:focus:ring-0">
              <option value="">Sharing</option><option value="single">Single</option><option value="double">Double</option><option value="triple">Triple</option>
            </select>
          </div>
        )}
        {tab === "flatmate" && (
          <div className="flex gap-2 md:gap-0">
            <select aria-label="Budget" value={fmBudget} onChange={(e) => setFmBudget(e.target.value)} className="input md:w-32 md:border-0 md:border-r md:rounded-none md:focus:ring-0">
              <option value="">Budget</option><option value="10000">Up to ₹10K</option><option value="15000">Up to ₹15K</option><option value="20000">Up to ₹20K</option><option value="30000">Up to ₹30K</option>
            </select>
            <select aria-label="Gender preference" value={gender} onChange={(e) => setGender(e.target.value)} className="input md:w-28 md:border-0 md:focus:ring-0">
              <option value="">Gender</option><option value="male">Male</option><option value="female">Female</option>
            </select>
          </div>
        )}
        <button type="submit" className="btn-primary md:m-1.5 md:rounded-lg"><Search className="h-5 w-5" /> Search</button>
      </div>
    </form>
  );
}
