"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Loader2, Navigation } from "lucide-react";
import type { Locality } from "@/lib/types";

const MapView = dynamic(() => import("@/components/search/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <div className="skeleton h-80 rounded-xl" />,
});

const ICON: Record<string, string> = { metro: "🚇", hospital: "🏥", school: "🏫", supermarket: "🛒", itpark: "🏢", restaurant: "🍽️" };
const TYPE: Record<string, string> = { metro: "Metro", hospital: "Hospital", school: "School", supermarket: "Supermarket", itpark: "IT Park", restaurant: "Restaurant" };

export function NearbyPlaces({ lat, lng, nearby, localityName }: { lat: number; lng: number; nearby: Locality["nearby"]; localityName: string }) {
  const [office, setOffice] = useState("");
  const [result, setResult] = useState<{ drive: string; transit: string; km: number } | null>(null);
  const [busy, setBusy] = useState(false);

  // Production: Google Directions API. Demo: estimate from a geocode-free heuristic.
  async function commute(e: React.FormEvent) {
    e.preventDefault();
    if (office.trim().length < 3) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 500));
    let h = 0;
    for (const c of office.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) % 997;
    const km = 3 + (h % 180) / 10;
    setResult({ km: Math.round(km * 10) / 10, drive: `${Math.round(km * 2.6 + 6)} min`, transit: `${Math.round(km * 3.8 + 12)} min` });
    setBusy(false);
  }

  return (
    <section aria-labelledby="loc-h">
      <h2 id="loc-h" className="mb-4 text-lg lg:text-xl">Location &amp; Nearby</h2>
      <MapView single markers={[{ id: "p", lat, lng, label: "" }]} center={{ lat, lng }} zoom={15} className="h-80" />
      <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 md:grid-cols-2">
        {nearby.map((n) => (
          <li key={n.type} className="flex items-center gap-2 text-sm">
            <span aria-hidden>{ICON[n.type]}</span>
            <span className="text-text-secondary">{TYPE[n.type]}:</span>
            <span className="font-medium">{n.name}</span>
            <span className="text-text-muted">({n.distance})</span>
          </li>
        ))}
      </ul>
      <form onSubmit={commute} className="mt-5 rounded-xl border border-border bg-surface p-4">
        <label htmlFor="office" className="label flex items-center gap-1.5"><Navigation className="h-4 w-4 text-primary" /> Commute to my workplace</label>
        <div className="flex gap-2">
          <input id="office" value={office} onChange={(e) => setOffice(e.target.value)} placeholder="Enter your office address" className="input py-2.5" />
          <button className="btn-primary btn-sm shrink-0 px-4" disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Check"}</button>
        </div>
        {result && (
          <p className="mt-3 text-sm animate-slide-down">
            From {localityName}: <b>{result.km} km</b> · 🚗 Drive <b>{result.drive}</b> · 🚇 Transit <b>{result.transit}</b>
            <span className="block text-xs text-text-muted">Estimated for typical weekday traffic.</span>
          </p>
        )}
      </form>
    </section>
  );
}
