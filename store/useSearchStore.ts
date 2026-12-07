"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BHK, Furnishing, TenantType } from "@/lib/types";

export interface SearchPreferences {
  cities: string[];
  localities: string[];
  bhk: BHK[];
  minRent: number | null;
  maxRent: number | null;
  furnishing: Furnishing[];
  tenant: TenantType | null;
  amenities: string[];
}

interface SearchState {
  /** Last city the user searched or picked — drives homepage sections. */
  city: string;
  view: "list" | "grid" | "map";
  prefs: SearchPreferences;
  setCity: (c: string) => void;
  setView: (v: SearchState["view"]) => void;
  setPrefs: (p: Partial<SearchPreferences>) => void;
}

export const DEFAULT_PREFS: SearchPreferences = {
  cities: [], localities: [], bhk: [], minRent: null, maxRent: null, furnishing: [], tenant: null, amenities: [],
};

export const useSearchStore = create<SearchState>()(
  persist(
    (set) => ({
      city: "bangalore",
      view: "list",
      prefs: DEFAULT_PREFS,
      setCity: (city) => set({ city }),
      setView: (view) => set({ view }),
      setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
    }),
    { name: "ff-search" },
  ),
);
