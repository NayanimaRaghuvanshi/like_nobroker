"use client";
import { useState } from "react";
import { Heart } from "lucide-react";
import { useShortlistStore } from "@/store/useShortlistStore";
import { cn } from "@/lib/utils";

export function ShortlistButton({ id, className, withLabel }: { id: string; className?: string; withLabel?: boolean }) {
  const active = useShortlistStore((s) => s.ids.includes(id));
  const toggle = useShortlistStore((s) => s.toggle);
  const [bounce, setBounce] = useState(0);
  return (
    <button
      aria-label={active ? "Remove from shortlist" : "Add to shortlist"}
      aria-pressed={active}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setBounce((b) => b + 1); toggle(id); }}
      className={cn("flex items-center justify-center gap-1.5 rounded-full bg-white/95 shadow-sm transition-colors hover:bg-white", withLabel ? "px-3 py-2 text-sm font-medium" : "h-9 w-9", className)}
    >
      <Heart key={bounce} className={cn("h-[18px] w-[18px]", bounce > 0 && "animate-heart", active ? "fill-error text-error" : "text-text-primary")} />
      {withLabel && (active ? "Shortlisted" : "Shortlist")}
    </button>
  );
}
