"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, LocateFixed, Lock, Sparkles } from "lucide-react";
import type { ZodType } from "zod";
import { ImageUploader, uploadWithProgress } from "./ImageUploader";
import { LocalityAutocomplete } from "@/components/search/LocalityAutocomplete";
import { PropertyDetail } from "@/components/property/PropertyDetail";
import { Select } from "@/components/ui/Select";
import { Checkbox } from "@/components/ui/Checkbox";
import { AmenityGrid } from "@/components/property/AmenityGrid";
import { toast } from "@/components/shared/Toast";
import { useAuthStore } from "@/store/useAuthStore";
import { api } from "@/lib/client-api";
import { CITIES, LOCALITY_SEED } from "@/lib/data/geo";
import {
  AGE_OPTIONS, BHK_OPTIONS, OWNER_PLANS, FACING_OPTIONS, FURNISHING_ITEMS, FURNISHING_OPTIONS, LOCK_IN_OPTIONS, PROPERTY_TYPES, TENANT_OPTIONS,
  amenityLabel, bhkLabel, facingLabel, furnishingLabel, propertyTypeLabel, tenantLabel,
} from "@/lib/constants";
import { step1Schema, step2Schema, step3Schema, step4Schema, step5Schema } from "@/lib/validations";
import type { BHK, Facing, Furnishing, Property, PropertyAge, PropertyType, TenantType } from "@/lib/types";
import { cn, formatINR } from "@/lib/utils";

const MapView = dynamic(() => import("@/components/search/MapView").then((m) => m.MapView), { ssr: false, loading: () => <div className="skeleton h-72 rounded-xl" /> });

const DRAFT_KEY = "ff-post-property-draft";
const STEPS = ["Basic Details", "Location", "Rent & Details", "Photos & Video", "Preview"];

interface FormState {
  propertyType: PropertyType | "";
  bhkType: BHK | "";
  builtUpArea: number | "";
  floorNumber: number | "";
  totalFloors: number | "";
  propertyAge: PropertyAge | "";
  facing: Facing | "";
  bathrooms: number;
  balconies: number;
  city: string;
  locality: string;
  localityName: string;
  societyName: string;
  addressLine: string;
  pinCode: string;
  lat: number | null;
  lng: number | null;
  monthlyRent: number | "";
  maintenance: number | "";
  maintenanceIncluded: boolean;
  securityDeposit: number | "";
  depositMonths: number | null;
  lockInMonths: number;
  availableImmediately: boolean;
  availableFrom: string;
  furnishing: Furnishing | "";
  furnishingItems: Record<string, number>;
  preferredTenant: TenantType[];
  petsAllowed: boolean | null;
  nonVegAllowed: boolean | null;
  parking: "none" | "bike" | "car" | "both";
  amenities: string[];
  description: string;
  photos: { url: string; label?: string }[];
  videoUrl: string | null;
  floorPlanUrl: string | null;
  contactPreference: "show_phone" | "whatsapp_only";
  confirmOwner: boolean;
  agreeTerms: boolean;
}

const INITIAL: FormState = {
  propertyType: "", bhkType: "", builtUpArea: "", floorNumber: "", totalFloors: "", propertyAge: "", facing: "",
  bathrooms: 1, balconies: 0, city: "", locality: "", localityName: "", societyName: "", addressLine: "", pinCode: "",
  lat: null, lng: null, monthlyRent: "", maintenance: "", maintenanceIncluded: false, securityDeposit: "", depositMonths: 2,
  lockInMonths: 11, availableImmediately: true, availableFrom: "", furnishing: "", furnishingItems: {}, preferredTenant: [],
  petsAllowed: null, nonVegAllowed: null, parking: "car", amenities: [], description: "", photos: [], videoUrl: null,
  floorPlanUrl: null, contactPreference: "show_phone", confirmOwner: false, agreeTerms: false,
};

const num = (v: number | "") => (v === "" ? undefined : v);
const SCHEMAS: ZodType[] = [step1Schema, step2Schema, step3Schema, step4Schema, step5Schema];

function stepPayload(s: FormState, step: number): unknown {
  switch (step) {
    case 0: return { propertyType: s.propertyType || undefined, bhkType: s.bhkType || undefined, builtUpArea: num(s.builtUpArea), floorNumber: num(s.floorNumber), totalFloors: num(s.totalFloors), propertyAge: s.propertyAge || undefined, facing: s.facing || undefined, bathrooms: s.bathrooms, balconies: s.balconies };
    case 1: return { city: s.city, locality: s.locality, societyName: s.societyName, addressLine: s.addressLine, pinCode: s.pinCode, lat: s.lat ?? undefined, lng: s.lng ?? undefined };
    case 2: return {
      monthlyRent: num(s.monthlyRent), maintenance: s.maintenanceIncluded ? 0 : s.maintenance === "" ? 0 : s.maintenance, maintenanceIncluded: s.maintenanceIncluded,
      securityDeposit: s.depositMonths != null && s.monthlyRent !== "" ? s.monthlyRent * s.depositMonths : num(s.securityDeposit),
      lockInMonths: s.lockInMonths, availableImmediately: s.availableImmediately, availableFrom: s.availableImmediately ? null : s.availableFrom || null,
      furnishing: s.furnishing || undefined, furnishingItems: s.furnishing === "unfurnished" ? {} : s.furnishingItems, preferredTenant: s.preferredTenant,
      petsAllowed: s.petsAllowed ?? undefined, nonVegAllowed: s.nonVegAllowed ?? undefined, parking: s.parking, amenities: s.amenities, description: s.description,
    };
    case 3: return { photos: s.photos, videoUrl: s.videoUrl, floorPlanUrl: s.floorPlanUrl };
    default: return { contactPreference: s.contactPreference, confirmOwner: s.confirmOwner, agreeTerms: s.agreeTerms };
  }
}

function validateStep(s: FormState, step: number) {
  const r = SCHEMAS[step].safeParse(stepPayload(s, step));
  if (r.success) return {};
  const errs: Record<string, string> = {};
  for (const issue of r.error.issues) {
    const k = String(issue.path[0] ?? "form");
    errs[k] ??= issue.message.startsWith("Invalid input") ? "This field is required" : issue.message;
  }
  return errs;
}

/** Local "AI" description writer — swap for an LLM call in production. */
function generateDescription(s: FormState) {
  const parts = [
    `Spacious ${s.bhkType ? bhkLabel(s.bhkType as BHK) : ""} ${s.furnishing ? furnishingLabel(s.furnishing as Furnishing).toLowerCase() : ""} ${s.propertyType ? propertyTypeLabel(s.propertyType as PropertyType).toLowerCase() : "home"} for rent in ${s.localityName || "a prime locality"}${s.societyName ? `, ${s.societyName}` : ""}.`,
    s.builtUpArea ? `Offers ${s.builtUpArea} sq.ft of well-planned space${s.facing ? ` with ${facingLabel(s.facing as Facing).toLowerCase()} facing` : ""}, ${s.bathrooms} bathroom${s.bathrooms > 1 ? "s" : ""}${s.balconies ? ` and ${s.balconies} balcon${s.balconies > 1 ? "ies" : "y"}` : ""}.` : "",
    Object.keys(s.furnishingItems).length ? `Comes with ${Object.keys(s.furnishingItems).slice(0, 4).map((k) => FURNISHING_ITEMS.find((f) => f.value === k)?.label.toLowerCase()).join(", ")}.` : "",
    s.amenities.length ? `Society amenities include ${s.amenities.slice(0, 4).map(amenityLabel).join(", ").toLowerCase()}.` : "",
    s.preferredTenant.length ? `Ideal for ${s.preferredTenant.map(tenantLabel).join(" / ").toLowerCase()}.` : "",
    s.availableImmediately ? "Available for immediate move-in." : "",
  ];
  return parts.filter(Boolean).join(" ").replace(/\s+/g, " ").slice(0, 500);
}

function ButtonGroup<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T | ""; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button type="button" role="radio" aria-checked={value === o.value} key={String(o.value)} onClick={() => onChange(o.value)}
          className={cn("min-h-[44px] min-w-[56px] rounded-lg border px-4 text-sm font-medium transition-colors", value === o.value ? "border-primary bg-primary text-white" : "border-border bg-surface hover:border-primary hover:text-primary")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Field({ label, required, error, helper, children, htmlFor }: { label: string; required?: boolean; error?: string; helper?: string; children: React.ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">{label}{required && <span className="text-error">*</span>}</label>
      {children}
      {error ? <p className="error-text">{error}</p> : helper ? <p className="helper">{helper}</p> : null}
    </div>
  );
}

function CurrencyInput({ value, onChange, id, error, disabled, placeholder }: { value: number | ""; onChange: (v: number | "") => void; id: string; error?: boolean; disabled?: boolean; placeholder?: string }) {
  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary">₹</span>
      <input id={id} inputMode="numeric" disabled={disabled} placeholder={placeholder} value={value === "" ? "" : value.toLocaleString("en-IN")}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); onChange(d ? Number(d) : ""); }}
        className={cn("input pl-8 tabular-nums disabled:bg-slate-50", error && "input-error")} />
    </div>
  );
}

export function PostPropertyForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, loaded, openAuth } = useAuthStore();
  const step = Math.min(4, Math.max(0, Number(sp.get("step") ?? 1) - 1));
  const [s, setS] = useState<FormState>(INITIAL);
  const [hydrated, setHydrated] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [publishing, setPublishing] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const set = useCallback(<K extends keyof FormState>(k: K, v: FormState[K]) => setS((prev) => ({ ...prev, [k]: v })), []);
  const goto = useCallback((n: number) => { router.push(`/post-property?step=${n + 1}`, { scroll: false }); window.scrollTo({ top: 0, behavior: "smooth" }); }, [router]);

  // Restore draft, then auto-save every 10 seconds.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) setS({ ...INITIAL, ...JSON.parse(raw), confirmOwner: false, agreeTerms: false });
    } catch { /* ignore corrupt draft */ }
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    const t = setInterval(() => { localStorage.setItem(DRAFT_KEY, JSON.stringify(s)); setSavedAt(new Date()); }, 10000);
    return () => clearInterval(t);
  }, [s, hydrated]);

  // Don't allow jumping ahead past an invalid step via the URL.
  useEffect(() => {
    if (!hydrated) return;
    for (let i = 0; i < step; i++) {
      if (Object.keys(validateStep(s, i)).length) { goto(i); return; }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, hydrated]);

  // Inline validation on blur: re-validate the current step, show errors only for touched fields.
  const blur = (k: string) => { setTouched((t) => ({ ...t, [k]: true })); setErrors(validateStep(s, step)); };
  useEffect(() => { if (Object.keys(touched).length) setErrors(validateStep(s, step)); }, [s, step, touched]);
  const err = (k: string) => (touched[k] || touched.__all ? errors[k] : undefined);

  function next() {
    const e = validateStep(s, step);
    setErrors(e);
    setTouched({ __all: true });
    if (Object.keys(e).length) { toast("Please fix the highlighted fields", "error"); return; }
    localStorage.setItem(DRAFT_KEY, JSON.stringify(s));
    setTouched({});
    goto(step + 1);
  }

  const preview: Property = useMemo(() => {
    const p = stepPayload(s, 2) as Record<string, unknown>;
    return {
      id: "preview", ref: "FF-PREVIEW", ownerId: user?.id ?? "", slug: "preview", status: "pending",
      propertyType: (s.propertyType || "apartment") as PropertyType, bhkType: (s.bhkType || "2BHK") as BHK,
      builtUpArea: Number(s.builtUpArea) || 0, floorNumber: Number(s.floorNumber) || 0, totalFloors: Number(s.totalFloors) || 1,
      propertyAge: (s.propertyAge || "new") as PropertyAge, facing: (s.facing || "E") as Facing, bathrooms: s.bathrooms, balconies: s.balconies,
      city: s.city, locality: s.locality || "your-locality", societyName: s.societyName || null, addressLine: s.addressLine || null, pinCode: s.pinCode,
      lat: s.lat ?? 12.97, lng: s.lng ?? 77.59, monthlyRent: Number(s.monthlyRent) || 0, maintenance: Number(p.maintenance) || 0,
      maintenanceIncluded: s.maintenanceIncluded, securityDeposit: Number(p.securityDeposit) || 0, lockInMonths: s.lockInMonths,
      availableFrom: s.availableImmediately ? null : s.availableFrom, availableImmediately: s.availableImmediately,
      furnishing: (s.furnishing || "unfurnished") as Furnishing, furnishingItems: s.furnishing === "unfurnished" ? {} : s.furnishingItems,
      preferredTenant: s.preferredTenant, petsAllowed: !!s.petsAllowed, nonVegAllowed: s.nonVegAllowed !== false, smokingAllowed: false,
      parking: s.parking, photos: s.photos, videoUrl: s.videoUrl, floorPlanUrl: s.floorPlanUrl, amenities: s.amenities,
      description: s.description || null, viewCount: 0, enquiryCount: 0, shortlistCount: 0, isVerified: false, isBoosted: false,
      contactPreference: s.contactPreference, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
  }, [s, user?.id]);

  async function publish() {
    const e = validateStep(s, 4);
    setErrors(e);
    setTouched({ __all: true });
    if (Object.keys(e).length) return;
    setPublishing(true);
    try {
      const body = { ...(stepPayload(s, 0) as object), ...(stepPayload(s, 1) as object), ...(stepPayload(s, 2) as object), ...(stepPayload(s, 3) as object), contactPreference: s.contactPreference };
      const r = await api<{ property: Property }>("/api/properties", { method: "POST", json: body });
      localStorage.removeItem(DRAFT_KEY);
      router.push(`/post-property/success?id=${r.property.id}&slug=${r.property.slug}`);
    } catch (e) {
      toast((e as Error).message, "error");
      setPublishing(false);
    }
  }

  async function uploadSingle(kind: "video" | "floorPlan", file: File) {
    if (kind === "video" && file.size > 100 * 1024 * 1024) return toast("Video must be under 100MB", "error");
    if (kind === "video") {
      const duration = await new Promise<number>((res) => {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.onloadedmetadata = () => { res(v.duration); URL.revokeObjectURL(v.src); };
        v.onerror = () => res(0);
        v.src = URL.createObjectURL(file);
      });
      if (duration > 125) return toast("Video tour must be 2 minutes or shorter", "error");
    }
    try {
      const url = await uploadWithProgress(kind === "video" ? "/api/upload/video" : "/api/upload/image", file, () => {});
      set(kind === "video" ? "videoUrl" : "floorPlanUrl", url);
      toast(kind === "video" ? "Video uploaded" : "Floor plan uploaded", "success");
    } catch (e) { toast((e as Error).message, "error"); }
  }

  if (!loaded || !hydrated) return <div className="mx-auto max-w-2xl px-4 py-16"><div className="skeleton h-96 rounded-xl" /></div>;
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-light"><Lock className="h-7 w-7 text-primary" /></div>
        <h1 className="mt-4 text-2xl lg:text-3xl">Post Your Property — It&apos;s FREE</h1>
        <p className="mt-2 text-text-secondary">Log in or create a free account to list your property. Your progress is saved automatically.</p>
        <button onClick={() => openAuth()} className="btn-primary mt-6">Log in or sign up to continue</button>
      </div>
    );
  }

  const cityLocalities = s.city ? LOCALITY_SEED[s.city] : [];
  const photoLimit = Number(OWNER_PLANS.find((p) => p.id === user.subscriptionPlan)?.features["Photos per listing"] ?? 5);

  return (
    <div className="mx-auto max-w-2xl px-4 pb-16 pt-8">
      {/* Progress */}
      <ol className="mb-8 flex" aria-label="Progress">
        {STEPS.map((label, i) => (
          <li key={label} className="w-1/5 text-center" aria-current={i === step ? "step" : undefined}>
            <div className="relative flex items-center justify-center">
              <div className={cn("absolute left-0 right-1/2 top-1/2 h-1 -translate-y-1/2", i === 0 ? "bg-transparent" : i <= step ? "bg-primary" : "bg-border")} />
              <div className={cn("absolute left-1/2 right-0 top-1/2 h-1 -translate-y-1/2", i === 4 ? "bg-transparent" : i < step ? "bg-primary" : "bg-border")} />
              <button type="button" disabled={i > step} onClick={() => goto(i)}
                className={cn("relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors", i < step ? "border-primary bg-primary text-white" : i === step ? "border-primary bg-surface text-primary ring-4 ring-primary/20" : "border-border bg-surface text-text-muted")}>
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </button>
            </div>
            <div className={cn("mt-2 text-[11px] font-medium md:text-xs", i === step ? "text-primary" : "text-text-secondary")}>{label}</div>
          </li>
        ))}
      </ol>

      {step === 0 && <h1 className="mb-6 text-center text-2xl lg:text-3xl">Post Your Property — It&apos;s FREE</h1>}

      <div className={cn("rounded-xl border border-border bg-surface p-5 shadow-sm md:p-8", step === 4 && "border-0 bg-transparent p-0 shadow-none md:p-0")}>
        {step === 0 && (
          <div className="space-y-6">
            <h2 className="text-xl lg:text-2xl">Basic Details</h2>
            <Field label="Property Type" required error={err("propertyType")}>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Property type">
                {PROPERTY_TYPES.filter((t) => t.value !== "villa").map((t) => (
                  <button type="button" role="radio" aria-checked={s.propertyType === t.value} key={t.value} onClick={() => { set("propertyType", t.value); setTouched((x) => ({ ...x, propertyType: true })); }}
                    className={cn("flex items-center justify-between rounded-xl border p-4 text-left transition-colors", s.propertyType === t.value ? "border-2 border-primary bg-primary-light" : "border-border hover:border-primary")}>
                    <span><span className="block text-2xl" aria-hidden>{t.icon}</span><span className="mt-1 block text-sm font-semibold">{t.value === "independent_house" ? "Independent House/Villa" : t.label}</span></span>
                    <span className={cn("h-5 w-5 rounded-full border-2", s.propertyType === t.value ? "border-[6px] border-primary" : "border-border-hover")} />
                  </button>
                ))}
              </div>
            </Field>
            <Field label="BHK Type" required error={err("bhkType")}>
              <ButtonGroup label="BHK type" options={BHK_OPTIONS} value={s.bhkType} onChange={(v) => { set("bhkType", v); setTouched((x) => ({ ...x, bhkType: true })); }} />
            </Field>
            <Field label="Built-Up Area" required htmlFor="area" error={err("builtUpArea")}>
              <div className="relative">
                <input id="area" inputMode="numeric" value={s.builtUpArea} onChange={(e) => set("builtUpArea", e.target.value ? Number(e.target.value.replace(/\D/g, "")) : "")} onBlur={() => blur("builtUpArea")} placeholder="e.g. 1050" className={cn("input pr-14", err("builtUpArea") && "input-error")} />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-text-secondary">sq ft</span>
              </div>
            </Field>
            <Field label="Floor Number" required error={err("floorNumber") ?? err("totalFloors")} helper="Use 0 for ground floor">
              <div className="flex items-center gap-2 text-sm">
                Floor
                <input aria-label="Floor" inputMode="numeric" value={s.floorNumber} onChange={(e) => set("floorNumber", e.target.value === "" ? "" : Number(e.target.value.replace(/\D/g, "")))} onBlur={() => blur("floorNumber")} className={cn("input w-20 text-center", err("floorNumber") && "input-error")} />
                of
                <input aria-label="Total floors" inputMode="numeric" value={s.totalFloors} onChange={(e) => set("totalFloors", e.target.value === "" ? "" : Number(e.target.value.replace(/\D/g, "")))} onBlur={() => blur("totalFloors")} className={cn("input w-20 text-center", err("totalFloors") && "input-error")} />
                total floors
              </div>
            </Field>
            <div className="grid gap-6 md:grid-cols-2">
              <Field label="Property Age" required htmlFor="age" error={err("propertyAge")}>
                <Select id="age" value={s.propertyAge} onChange={(v) => set("propertyAge", v as PropertyAge)} onBlur={() => blur("propertyAge")} placeholder="Select age" error={!!err("propertyAge")}
                  options={AGE_OPTIONS.map((a) => ({ value: a.value, label: a.value === "new" ? "New Construction" : `${a.label.replace(" yr", " years")}` }))} />
              </Field>
              <Field label="Facing" required htmlFor="facing" error={err("facing")}>
                <Select id="facing" value={s.facing} onChange={(v) => set("facing", v as Facing)} onBlur={() => blur("facing")} placeholder="Select facing" options={FACING_OPTIONS} error={!!err("facing")} />
              </Field>
            </div>
            <Field label="Bathrooms" required>
              <ButtonGroup label="Bathrooms" options={[1, 2, 3, 4].map((n) => ({ value: n, label: n === 4 ? "4+" : String(n) }))} value={s.bathrooms} onChange={(v) => set("bathrooms", v)} />
            </Field>
            <Field label="Balconies">
              <ButtonGroup label="Balconies" options={[0, 1, 2, 3].map((n) => ({ value: n, label: n === 3 ? "3+" : String(n) }))} value={s.balconies} onChange={(v) => set("balconies", v)} />
            </Field>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <h2 className="text-xl lg:text-2xl">Location</h2>
            <Field label="City" required htmlFor="city" error={err("city")}>
              <Select id="city" value={s.city} placeholder="Select city" error={!!err("city")} options={CITIES.map((c) => ({ value: c.slug, label: c.name }))}
                onChange={(v) => { const c = CITIES.find((x) => x.slug === v); setS((p) => ({ ...p, city: v, locality: "", localityName: "", lat: c?.lat ?? null, lng: c?.lng ?? null })); }} onBlur={() => blur("city")} />
            </Field>
            <Field label="Locality / Area" required htmlFor="locality" error={err("locality")} helper={s.city ? `${cityLocalities.length} supported localities — select from suggestions` : "Select a city first"}>
              <LocalityAutocomplete id="locality" city={s.city || undefined} value={s.localityName} error={!!err("locality")}
                onTextChange={(t) => setS((p) => ({ ...p, localityName: t, locality: "" }))}
                onSelect={(l) => { setS((p) => ({ ...p, city: l.city, locality: l.slug, localityName: l.name, lat: l.lat, lng: l.lng, pinCode: p.pinCode || l.pin })); setTouched((x) => ({ ...x, locality: true })); }} />
            </Field>
            <Field label="Society / Building Name" htmlFor="society">
              <input id="society" value={s.societyName} onChange={(e) => set("societyName", e.target.value)} placeholder="e.g. Sunshine Residency" className="input" />
            </Field>
            <Field label="Address Line" htmlFor="address">
              <input id="address" value={s.addressLine} onChange={(e) => set("addressLine", e.target.value)} placeholder="Street, landmark" className="input" />
            </Field>
            <Field label="PIN Code" required htmlFor="pin" error={err("pinCode")}>
              <input id="pin" inputMode="numeric" maxLength={6} value={s.pinCode} onChange={(e) => set("pinCode", e.target.value.replace(/\D/g, "").slice(0, 6))} onBlur={() => blur("pinCode")} placeholder="560034" className={cn("input tabular-nums", err("pinCode") && "input-error")} />
            </Field>
            <Field label="Map Location" required error={err("lat")} helper="Drag the pin to your building's exact location">
              <div className="mb-2 flex justify-end">
                <button type="button" className="btn-ghost btn-sm" onClick={() => {
                  if (!navigator.geolocation) return toast("Geolocation not supported", "error");
                  navigator.geolocation.getCurrentPosition(
                    (pos) => setS((p) => ({ ...p, lat: pos.coords.latitude, lng: pos.coords.longitude })),
                    () => toast("Couldn't get your location — please allow location access", "error"),
                  );
                }}><LocateFixed className="h-4 w-4" /> 📍 Use My Location</button>
              </div>
              {s.lat != null && s.lng != null ? (
                <MapView single draggable markers={[{ id: "pin", lat: s.lat, lng: s.lng, label: "" }]} center={{ lat: s.lat, lng: s.lng }} zoom={s.locality ? 15 : 11} className="h-72"
                  onDrag={(p) => setS((x) => ({ ...x, lat: p.lat, lng: p.lng }))} />
              ) : (
                <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-border bg-slate-50 text-sm text-text-secondary">Select a city or locality to place the pin</div>
              )}
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h2 className="text-xl lg:text-2xl">Rent &amp; Details</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <Field label="Monthly Rent" required htmlFor="rent" error={err("monthlyRent")}>
                <CurrencyInput id="rent" value={s.monthlyRent} onChange={(v) => set("monthlyRent", v)} error={!!err("monthlyRent")} placeholder="18,000" />
              </Field>
              <Field label="Maintenance" required htmlFor="maint" error={err("maintenance")}>
                <CurrencyInput id="maint" value={s.maintenanceIncluded ? "" : s.maintenance} disabled={s.maintenanceIncluded} onChange={(v) => set("maintenance", v)} placeholder={s.maintenanceIncluded ? "Included in rent" : "3,000"} />
                <Checkbox className="mt-1" label="Included in rent" checked={s.maintenanceIncluded} onChange={() => set("maintenanceIncluded", !s.maintenanceIncluded)} />
              </Field>
            </div>
            <Field label="Security Deposit" required error={err("securityDeposit")} helper={s.depositMonths && s.monthlyRent ? `= ${formatINR(s.monthlyRent * s.depositMonths)}` : undefined}>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 5, 6, 10].map((m) => (
                  <button type="button" key={m} onClick={() => set("depositMonths", m)} className={cn("chip", s.depositMonths === m && "chip-selected")}>{m} month{m > 1 ? "s" : ""}</button>
                ))}
                <button type="button" onClick={() => set("depositMonths", null)} className={cn("chip", s.depositMonths == null && "chip-selected")}>Custom</button>
              </div>
              {s.depositMonths == null && <div className="mt-2"><CurrencyInput id="deposit" value={s.securityDeposit} onChange={(v) => set("securityDeposit", v)} placeholder="1,00,000" /></div>}
            </Field>
            <div className="grid gap-6 md:grid-cols-2">
              <Field label="Lock-in Period" htmlFor="lockin">
                <Select id="lockin" value={String(s.lockInMonths)} onChange={(v) => set("lockInMonths", Number(v))} options={LOCK_IN_OPTIONS.map((m) => ({ value: String(m), label: m ? `${m} months` : "None" }))} />
              </Field>
              <Field label="Available From" required htmlFor="avail" error={err("availableFrom")}>
                <input id="avail" type="date" min={new Date().toISOString().slice(0, 10)} disabled={s.availableImmediately} value={s.availableFrom} onChange={(e) => set("availableFrom", e.target.value)} onBlur={() => blur("availableFrom")} className={cn("input disabled:bg-slate-50", err("availableFrom") && "input-error")} />
                <Checkbox className="mt-1" label="Immediately" checked={s.availableImmediately} onChange={() => set("availableImmediately", !s.availableImmediately)} />
              </Field>
            </div>
            <Field label="Furnishing Status" required error={err("furnishing")}>
              <ButtonGroup label="Furnishing" options={FURNISHING_OPTIONS.map((f) => ({ value: f.value, label: f.value === "furnished" ? "Fully Furnished" : f.label }))} value={s.furnishing} onChange={(v) => { set("furnishing", v); setTouched((x) => ({ ...x, furnishing: true })); }} />
            </Field>
            {s.furnishing && s.furnishing !== "unfurnished" && (
              <Field label="Furnishing Items">
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {FURNISHING_ITEMS.map((it) => {
                    const n = s.furnishingItems[it.value] ?? 0;
                    return (
                      <div key={it.value} className={cn("flex items-center justify-between rounded-lg border px-3 py-1.5", n ? "border-primary bg-primary-light/50" : "border-border")}>
                        <Checkbox label={it.label} checked={n > 0} onChange={() => { const items = { ...s.furnishingItems }; if (n) delete items[it.value]; else items[it.value] = 1; set("furnishingItems", items); }} />
                        {it.countable && n > 0 && (
                          <div className="flex items-center gap-1">
                            <button type="button" aria-label={`Fewer ${it.label}`} onClick={() => set("furnishingItems", { ...s.furnishingItems, [it.value]: Math.max(1, n - 1) })} className="h-7 w-7 rounded border border-border bg-white">−</button>
                            <span className="w-5 text-center text-sm tabular-nums">{n}</span>
                            <button type="button" aria-label={`More ${it.label}`} onClick={() => set("furnishingItems", { ...s.furnishingItems, [it.value]: Math.min(9, n + 1) })} className="h-7 w-7 rounded border border-border bg-white">+</button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Field>
            )}
            <Field label="Preferred Tenant" required error={err("preferredTenant")}>
              <div className="flex flex-wrap gap-2">
                {TENANT_OPTIONS.map((t) => {
                  const on = s.preferredTenant.includes(t.value);
                  return <button type="button" key={t.value} aria-pressed={on} onClick={() => { set("preferredTenant", on ? s.preferredTenant.filter((x) => x !== t.value) : [...s.preferredTenant, t.value]); setTouched((x) => ({ ...x, preferredTenant: true })); }} className={cn("chip", on && "chip-selected")}>{on && <Check className="h-3.5 w-3.5" />}{t.label}</button>;
                })}
              </div>
            </Field>
            <div className="grid gap-6 md:grid-cols-2">
              <Field label="Pets Allowed" required error={err("petsAllowed")}>
                <ButtonGroup label="Pets allowed" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} value={s.petsAllowed == null ? "" : s.petsAllowed ? "yes" : "no"} onChange={(v) => set("petsAllowed", v === "yes")} />
              </Field>
              <Field label="Non-Veg" required error={err("nonVegAllowed")}>
                <ButtonGroup label="Non-veg" options={[{ value: "yes", label: "Allowed" }, { value: "no", label: "Not Preferred" }]} value={s.nonVegAllowed == null ? "" : s.nonVegAllowed ? "yes" : "no"} onChange={(v) => set("nonVegAllowed", v === "yes")} />
              </Field>
            </div>
            <Field label="Parking">
              <ButtonGroup label="Parking" options={[{ value: "none", label: "None" }, { value: "bike", label: "Bike" }, { value: "car", label: "Car" }, { value: "both", label: "Car + Bike" }]} value={s.parking} onChange={(v) => set("parking", v as FormState["parking"])} />
            </Field>
            <Field label="Society Amenities">
              <AmenityGrid mode="full" amenities={[]} selected={s.amenities} onToggle={(a) => set("amenities", s.amenities.includes(a) ? s.amenities.filter((x) => x !== a) : [...s.amenities, a])} />
            </Field>
            <Field label="Description" htmlFor="desc" error={err("description")}>
              <div className="mb-2 flex justify-end">
                <button type="button" onClick={() => { set("description", generateDescription(s)); toast("Description generated — feel free to edit it", "success"); }} className="btn-ghost btn-sm"><Sparkles className="h-4 w-4" /> ✨ Generate description</button>
              </div>
              <textarea id="desc" rows={5} maxLength={500} value={s.description} onChange={(e) => set("description", e.target.value)} placeholder="Describe what makes your home special — light, views, neighbourhood…" className="input resize-y" />
              <div className={cn("mt-1 text-right text-xs tabular-nums", s.description.length > 450 ? "text-warning" : "text-text-muted")}>{s.description.length}/500</div>
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h2 className="text-xl lg:text-2xl">Photos &amp; Video</h2>
            <p className="rounded-lg bg-primary-light p-3 text-sm text-primary">📸 Listings with 10+ photos get 3x more enquiries!</p>
            <ImageUploader value={s.photos} max={photoLimit} onChange={(v) => { set("photos", v); setTouched((x) => ({ ...x, photos: true })); }} error={err("photos")} />
            {photoLimit < 20 && (
              <p className="text-xs text-text-secondary">Your {user.subscriptionPlan} plan allows {photoLimit} photos per listing. <Link href="/pricing/owners" className="font-medium text-primary hover:underline">Upgrade for up to 20 →</Link></p>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Video Tour (optional)" helper="Up to 2 minutes, max 100MB">
                {s.videoUrl ? (
                  <div className="flex items-center justify-between rounded-lg border border-success/30 bg-success-light px-3 py-2.5 text-sm text-success">🎥 Video uploaded <button type="button" onClick={() => set("videoUrl", null)} className="text-error">Remove</button></div>
                ) : (
                  <label className="btn-secondary w-full cursor-pointer">Upload video<input type="file" accept="video/*" hidden onChange={(e) => e.target.files?.[0] && void uploadSingle("video", e.target.files[0])} /></label>
                )}
              </Field>
              <Field label="Floor Plan (optional)" helper="Image file">
                {s.floorPlanUrl ? (
                  <div className="flex items-center justify-between rounded-lg border border-success/30 bg-success-light px-3 py-2.5 text-sm text-success">📐 Floor plan added <button type="button" onClick={() => set("floorPlanUrl", null)} className="text-error">Remove</button></div>
                ) : (
                  <label className="btn-secondary w-full cursor-pointer">Upload floor plan<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && void uploadSingle("floorPlan", e.target.files[0])} /></label>
                )}
              </Field>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <h2 className="text-xl lg:text-2xl">Preview &amp; Publish</h2>
            <div className="overflow-hidden rounded-xl border border-border bg-surface pb-6 md:p-6">
              <PropertyDetail p={preview} nearby={[]} readOnly />
            </div>
            <section className="rounded-xl border border-border bg-surface p-5">
              <h3 className="text-lg lg:text-lg">Verification</h3>
              <ul className="mt-3 space-y-2 text-sm">
                <li>📞 Contact number: +91 {user.phone}</li>
                <li>⏳ Photos will be reviewed within 24 hours</li>
                <li className="flex flex-wrap items-center gap-2">🏆 Upload ownership proof for Verified Owner badge <span className="text-text-muted">(optional)</span>
                  <label className="cursor-pointer text-sm font-medium text-primary hover:underline">Upload document<input type="file" hidden accept="image/*,application/pdf" onChange={(e) => e.target.files?.[0] && toast("Document received — we'll review it with your listing", "success")} /></label>
                </li>
              </ul>
            </section>
            <section className="rounded-xl border border-border bg-surface p-5">
              <h3 className="text-lg lg:text-lg">Contact preferences</h3>
              <div className="mt-2">
                <Checkbox type="radio" name="contact" label="Show my number to logged-in seekers" checked={s.contactPreference === "show_phone"} onChange={() => set("contactPreference", "show_phone")} />
                <Checkbox type="radio" name="contact" label="WhatsApp only (hide phone)" checked={s.contactPreference === "whatsapp_only"} onChange={() => set("contactPreference", "whatsapp_only")} />
              </div>
              <div className="mt-4 space-y-1 border-t border-border pt-4">
                <Checkbox label="I confirm this is my property and details are accurate" checked={s.confirmOwner} onChange={() => set("confirmOwner", !s.confirmOwner)} />
                {err("confirmOwner") && <p className="error-text">{err("confirmOwner")}</p>}
                <Checkbox label={<>I agree to the <a href="/terms" target="_blank" className="text-primary underline">Terms &amp; Conditions</a></>} checked={s.agreeTerms} onChange={() => set("agreeTerms", !s.agreeTerms)} />
                {err("agreeTerms") && <p className="error-text">{err("agreeTerms")}</p>}
              </div>
            </section>
            <button type="button" onClick={publish} disabled={publishing} className="btn w-full rounded-xl bg-success px-8 py-4 text-lg font-semibold text-white shadow-lg hover:bg-green-600">
              {publishing ? <Loader2 className="h-6 w-6 animate-spin" /> : "Publish Listing — Free ✓"}
            </button>
            <div className="rounded-xl border border-accent/30 bg-accent-light p-5">
              <div className="font-semibold">💎 Upgrade to Premium (₹999/mo):</div>
              <div className="mt-1 text-sm text-text-secondary">• Featured in top results • Unlimited photos • Contact analytics • Boost every 3 days</div>
              <Link href="/pricing/owners" className="mt-3 inline-block font-semibold text-accent-hover hover:underline">Upgrade Now →</Link>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between">
        {step > 0 ? <button type="button" onClick={() => goto(step - 1)} className="btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</button> : <span />}
        <span className="hidden text-xs text-text-muted md:block">{savedAt ? `Draft saved ${savedAt.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}` : "Draft auto-saves every 10s"}</span>
        {step < 4 && <button type="button" onClick={next} className="btn-primary">Save &amp; Continue <ArrowRight className="h-4 w-4" /></button>}
      </div>
    </div>
  );
}

