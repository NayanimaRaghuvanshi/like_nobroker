"use client";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export function Modal({ open, onClose, title, children, className, hideClose }: {
  open: boolean; onClose: () => void; title?: string; children: React.ReactNode; className?: string; hideClose?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  // Callers usually pass an inline onClose; keep it in a ref so the effect below runs only when
  // the modal opens/closes. Re-running it on every render would steal focus after each keystroke.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // Keep focus on an autoFocus field inside the dialog; otherwise focus the dialog itself.
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus?.();
    };
  }, [open]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 backdrop-blur-sm animate-fade-in md:items-center md:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panel}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn("relative max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-surface p-6 shadow-2xl outline-none animate-slide-up md:max-w-lg md:rounded-2xl md:p-8 md:animate-fade-in", className)}
      >
        {!hideClose && (
          <button onClick={onClose} aria-label="Close" className="absolute right-4 top-4 rounded-full p-1.5 text-text-secondary hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        )}
        {title && <h3 className="mb-4 pr-8 text-xl">{title}</h3>}
        {children}
      </div>
    </div>,
    document.body,
  );
}
