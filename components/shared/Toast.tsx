"use client";
import { create } from "zustand";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastType = "success" | "error" | "info";
interface ToastItem { id: number; message: string; type: ToastType }

const useToasts = create<{ items: ToastItem[]; push: (m: string, t: ToastType) => void; dismiss: (id: number) => void }>((set) => ({
  items: [],
  push(message, type) {
    const id = Date.now() + Math.random();
    set((s) => ({ items: [...s.items.slice(-3), { id, message, type }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((t) => t.id !== id) })), 4000);
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}));

export const toast = (message: string, type: ToastType = "info") => useToasts.getState().push(message, type);

const STYLES: Record<ToastType, { cls: string; Icon: typeof Info }> = {
  success: { cls: "border-success/30 bg-success-light text-success", Icon: CheckCircle2 },
  error: { cls: "border-error/30 bg-error-light text-error", Icon: XCircle },
  info: { cls: "border-primary/30 bg-primary-light text-primary", Icon: Info },
};

export function Toaster() {
  const { items, dismiss } = useToasts();
  return (
    <div aria-live="polite" className="fixed bottom-20 right-4 z-[100] flex flex-col gap-2 lg:bottom-6">
      {items.map((t) => {
        const { cls, Icon } = STYLES[t.type];
        return (
          <div key={t.id} role="status" className={cn("flex min-w-[260px] max-w-sm items-start gap-2 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg animate-slide-down", cls)}>
            <Icon className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1 text-text-primary">{t.message}</span>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-text-muted hover:text-text-primary">
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
