"use client";
import { create } from "zustand";
import { api } from "@/lib/client-api";

export interface SessionUser {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: "seeker" | "owner" | "both" | "admin";
  subscriptionPlan: string;
}

interface AuthState {
  user: SessionUser | null;
  loaded: boolean;
  modalOpen: boolean;
  /** Runs once after a successful login (e.g. finish the shortlist/contact the user clicked). */
  pendingAction: (() => void) | null;
  load: () => Promise<void>;
  setUser: (u: SessionUser | null) => void;
  openAuth: (after?: () => void) => void;
  closeAuth: () => void;
  completeAuth: (u: SessionUser) => void;
  logout: () => Promise<void>;
  /** Run `fn` now if logged in, otherwise after login. */
  requireAuth: (fn: () => void) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loaded: false,
  modalOpen: false,
  pendingAction: null,
  async load() {
    try {
      const r = await api<{ user: SessionUser | null; shortlist: string[] }>("/api/auth/me");
      set({ user: r.user, loaded: true });
      const { useShortlistStore } = await import("./useShortlistStore");
      useShortlistStore.getState().hydrate(r.shortlist);
    } catch {
      set({ loaded: true });
    }
  },
  setUser: (user) => set({ user }),
  openAuth: (after) => set({ modalOpen: true, pendingAction: after ?? null }),
  closeAuth: () => set({ modalOpen: false, pendingAction: null }),
  completeAuth(user) {
    const action = get().pendingAction;
    set({ user, modalOpen: false, pendingAction: null });
    void get().load();
    if (action) setTimeout(action, 0);
  },
  async logout() {
    await api("/api/auth/logout", { method: "POST" });
    set({ user: null });
    const { useShortlistStore } = await import("./useShortlistStore");
    useShortlistStore.getState().hydrate([]);
  },
  requireAuth(fn) {
    if (get().user) fn();
    else get().openAuth(fn);
  },
}));
