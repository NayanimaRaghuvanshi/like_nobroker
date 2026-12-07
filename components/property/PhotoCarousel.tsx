"use client";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import type { Photo } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Lightweight swipe carousel (CSS scroll-snap). Only the first image loads eagerly when `eager`. */
export function PhotoCarousel({ photos, alt, className, eager, max = 5 }: {
  photos: Photo[]; alt: string; className?: string; eager?: boolean; max?: number;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const shown = photos.slice(0, max);

  const go = (e: React.MouseEvent, dir: 1 | -1) => {
    e.preventDefault();
    e.stopPropagation();
    const el = track.current;
    if (!el) return;
    const next = Math.max(0, Math.min(shown.length - 1, index + dir));
    el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className={cn("group/carousel relative overflow-hidden bg-slate-100", className)}>
      <div
        ref={track}
        className="flex h-full w-full snap-x snap-mandatory overflow-x-auto no-scrollbar"
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {shown.map((p, i) => (
          <SmartImage key={i} src={p.url} alt={`${alt} — ${p.label ?? `photo ${i + 1}`}`} eager={eager && i === 0} className="h-full w-full shrink-0 snap-center" />
        ))}
      </div>
      {shown.length > 1 && (
        <>
          <button aria-label="Previous photo" onClick={(e) => go(e, -1)} className={cn("absolute left-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-md transition-opacity group-hover/carousel:flex", index === 0 && "!hidden")}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button aria-label="Next photo" onClick={(e) => go(e, 1)} className={cn("absolute right-2 top-1/2 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow-md transition-opacity group-hover/carousel:flex", index === shown.length - 1 && "!hidden")}>
            <ChevronRight className="h-4 w-4" />
          </button>
          <div className="pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {shown.map((_, i) => (
              <span key={i} className={cn("h-1.5 rounded-full bg-white shadow transition-all", i === index ? "w-4" : "w-1.5 opacity-70")} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
