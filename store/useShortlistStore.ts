"use client";
import { create } from "zustand";
import { api } from "@/lib/client-api";
import { toast } from "@/components/shared/Toast";
import { useAuthStore } from "./useAuthStore";

interface ShortlistState {
  ids: string[];
  /** Up to 3 property ids picked for the compare table. */
  compare: string[];
  hydrate: (ids: string[]) => void;
  has: (id: string) => boolean;
  toggle: (id: string) => void;
  toggleCompare: (id: string) => void;
  setCompare: (ids: string[]) => void;
}

export const useShortlistStore = create<ShortlistState>((set, get) => ({
  ids: [],
  compare: [],
  hydrate: (ids) => set({ ids }),
  has: (id) => get().ids.includes(id),
  toggle(id) {
    useAuthStore.getState().requireAuth(async () => {
      const had = get().ids.includes(id);
      set({ ids: had ? get().ids.filter((x) => x !== id) : [id, ...get().ids] });
      try {
        const r = had
          ? await api<{ ids: string[] }>(`/api/shortlists/${id}`, { method: "DELETE" })
          : await api<{ ids: string[] }>("/api/shortlists", { method: "POST", json: { property_id: id } });
        set({ ids: r.ids });
        toast(had ? "Removed from shortlist" : "Added to shortlist", "success");
      } catch (e) {
        set({ ids: had ? [id, ...get().ids] : get().ids.filter((x) => x !== id) });
        toast((e as Error).message, "error");
      }
    });
  },
  toggleCompare(id) {
    const c = get().compare;
    if (c.includes(id)) set({ compare: c.filter((x) => x !== id) });
    else if (c.length >= 3) toast("You can compare up to 3 properties", "info");
    else set({ compare: [...c, id] });
  },
  setCompare: (compare) => set({ compare: compare.slice(0, 3) }),
}));
