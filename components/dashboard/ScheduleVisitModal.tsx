"use client";
import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { cn } from "@/lib/utils";

const SLOTS = Array.from({ length: 12 }, (_, i) => 9 + i); // 9 AM – 8 PM start → ends 9 PM

export function ScheduleVisitModal({ open, onClose, onConfirm, title = "Schedule a Visit" }: {
  open: boolean; onClose: () => void; onConfirm: (date: string, time: string) => Promise<boolean | void>; title?: string;
}) {
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i); return d;
  }), []);
  const [date, setDate] = useState(() => days[1].toISOString().slice(0, 10));
  const [slot, setSlot] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const now = new Date();

  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="label">Pick a date</div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 no-scrollbar">
        {days.map((d) => {
          const iso = d.toISOString().slice(0, 10);
          return (
            <button key={iso} onClick={() => { setDate(iso); setSlot(null); }} className={cn("flex min-w-[60px] flex-col items-center rounded-lg border px-2 py-2 text-xs transition-colors", date === iso ? "border-primary bg-primary text-white" : "border-border hover:border-primary")}>
              <span className="font-medium uppercase">{d.toLocaleDateString("en-IN", { weekday: "short" })}</span>
              <span className="text-lg font-semibold">{d.getDate()}</span>
              <span>{d.toLocaleDateString("en-IN", { month: "short" })}</span>
            </button>
          );
        })}
      </div>
      <div className="label mt-4">Pick a time slot</div>
      <div className="grid grid-cols-3 gap-2 md:grid-cols-4">
        {SLOTS.map((h) => {
          const past = date === now.toISOString().slice(0, 10) && h <= now.getHours();
          const label = `${h % 12 || 12}${h < 12 ? " AM" : " PM"} – ${(h + 1) % 12 || 12}${h + 1 < 12 ? " AM" : " PM"}`;
          return (
            <button key={h} disabled={past} onClick={() => setSlot(h)} className={cn("rounded-lg border px-2 py-2 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40", slot === h ? "border-primary bg-primary text-white" : "border-border hover:border-primary")}>
              {label}
            </button>
          );
        })}
      </div>
      <button
        disabled={slot == null || busy}
        onClick={async () => {
          setBusy(true);
          const ok = await onConfirm(date, `${String(slot).padStart(2, "0")}:00`);
          setBusy(false);
          if (ok !== false) onClose();
        }}
        className="btn-primary mt-6 w-full"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirm Visit"}
      </button>
    </Modal>
  );
}
