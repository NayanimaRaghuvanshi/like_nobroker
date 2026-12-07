"use client";
import { ChevronDown } from "lucide-react";
import { CITIES } from "@/lib/data/geo";
import { useSearchStore } from "@/store/useSearchStore";

export function CitySwitcher() {
  const city = useSearchStore((s) => s.city);
  const setCity = useSearchStore((s) => s.setCity);
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Change city</span>
      <select value={city} onChange={(e) => setCity(e.target.value)} className="cursor-pointer appearance-none bg-transparent pr-7 font-heading text-primary outline-none">
        {CITIES.map((c) => <option key={c.slug} value={c.slug} className="text-base text-text-primary">{c.name}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-0 h-5 w-5 text-primary" />
    </label>
  );
}

export function useCityName() {
  const city = useSearchStore((s) => s.city);
  return { city, name: CITIES.find((c) => c.slug === city)?.name ?? "Bangalore" };
}
