"use client";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import { ShortlistButton } from "./ShortlistButton";
import { ShareButton } from "./ShareButton";
import { useShortlistStore } from "@/store/useShortlistStore";
import type { Photo } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PropertyGallery({ id, photos, title, url, videoUrl, floorPlanUrl, readOnly }: {
  id: string; photos: Photo[]; title: string; url: string; videoUrl: string | null; floorPlanUrl: string | null; readOnly?: boolean;
}) {
  const [tab, setTab] = useState<"photos" | "video" | "plan">("photos");
  const [main, setMain] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const inCompare = useShortlistStore((s) => s.compare.includes(id));
  const toggleCompare = useShortlistStore((s) => s.toggleCompare);
  const thumbs = photos.slice(0, 5);
  const more = photos.length - 5;

  return (
    <section aria-label="Photos">
      <div className="group relative aspect-[16/10] overflow-hidden bg-slate-100 md:rounded-xl">
        {tab === "photos" && (
          <button className="h-full w-full cursor-zoom-in overflow-hidden" onClick={() => setLightbox(main)} aria-label="Open fullscreen gallery">
            <SmartImage src={photos[main]?.url} alt={`${title} — ${photos[main]?.label ?? "photo"}`} eager className="h-full w-full transition-transform duration-500 xl:group-hover:scale-105" />
          </button>
        )}
        {tab === "video" && (videoUrl ? (
          <video src={videoUrl} controls className="h-full w-full bg-black" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-text-secondary">🎥 No video tour uploaded for this property yet.</div>
        ))}
        {tab === "plan" && (floorPlanUrl ? (
          <SmartImage src={floorPlanUrl} alt="Floor plan" className="h-full w-full !object-contain bg-white" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-text-secondary">📐 Floor plan not available.</div>
        ))}
        <div className="absolute bottom-3 left-3 flex gap-2">
          {([["photos", `🖼️ Photos (${photos.length})`], ["video", "🎥 Video Tour"], ["plan", "📐 Floor Plan"]] as const).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={cn("rounded-full px-3 py-1.5 text-xs font-medium shadow-sm backdrop-blur", tab === k ? "bg-primary text-white" : "bg-white/90 text-text-primary hover:bg-white")}>
              {label}
            </button>
          ))}
        </div>
        {!readOnly && (
          <div className="absolute right-3 top-3 flex gap-2">
            <ShortlistButton id={id} withLabel />
            <ShareButton url={url} title={title} withLabel className="hidden md:flex" />
            <button onClick={() => toggleCompare(id)} className={cn("flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium shadow-sm", inCompare ? "bg-primary text-white" : "bg-white/95 hover:bg-white")}>
              ⚖ <span className="hidden md:inline">Compare</span>
            </button>
          </div>
        )}
      </div>
      <div className="mt-2 grid grid-cols-5 gap-2 px-4 md:px-0">
        {thumbs.map((p, i) => (
          <button key={i} onClick={() => { setTab("photos"); if (i === 4 && more > 0) setLightbox(4); else setMain(i); }} className={cn("relative aspect-[4/3] overflow-hidden rounded-lg ring-2 ring-offset-1 transition", main === i && tab === "photos" ? "ring-primary" : "ring-transparent hover:ring-border-hover")}>
            <SmartImage src={p.url} alt={p.label ?? `Photo ${i + 1}`} className="h-full w-full" />
            {i === 4 && more > 0 && <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-sm font-semibold text-white">+{more} more</span>}
          </button>
        ))}
      </div>
      {lightbox != null && <Lightbox photos={photos} start={lightbox} onClose={() => setLightbox(null)} />}
    </section>
  );
}

function Lightbox({ photos, start, onClose }: { photos: Photo[]; start: number; onClose: () => void }) {
  const [i, setI] = useState(start);
  const [touchX, setTouchX] = useState<number | null>(null);
  const go = useCallback((d: number) => setI((x) => (x + d + photos.length) % photos.length), [photos.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [go, onClose]);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Photo gallery" className="fixed inset-0 z-[95] flex flex-col bg-black/95 animate-fade-in">
      <div className="flex items-center justify-between p-4 text-white">
        <span className="text-sm tabular-nums">{i + 1} / {photos.length}{photos[i].label ? ` · ${photos[i].label}` : ""}</span>
        <button onClick={onClose} aria-label="Close gallery" className="rounded-full p-2 hover:bg-white/10"><X className="h-6 w-6" /></button>
      </div>
      <div
        className="relative flex flex-1 touch-pinch-zoom items-center justify-center overflow-hidden px-2 md:px-16"
        onTouchStart={(e) => e.touches.length === 1 && setTouchX(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX == null) return;
          const dx = e.changedTouches[0].clientX - touchX;
          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
          setTouchX(null);
        }}
      >
        <SmartImage key={i} src={photos[i].url} alt={photos[i].label ?? `Photo ${i + 1}`} eager className="max-h-full max-w-full !object-contain animate-fade-in" />
        <button onClick={() => go(-1)} aria-label="Previous" className="absolute left-3 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 md:flex"><ChevronLeft /></button>
        <button onClick={() => go(1)} aria-label="Next" className="absolute right-3 hidden h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 md:flex"><ChevronRight /></button>
      </div>
      <div className="flex justify-center gap-2 overflow-x-auto p-4 no-scrollbar">
        {photos.map((p, k) => (
          <button key={k} onClick={() => setI(k)} className={cn("h-14 w-20 shrink-0 overflow-hidden rounded-md ring-2", k === i ? "ring-white" : "opacity-50 ring-transparent")}>
            <SmartImage src={p.url} alt="" className="h-full w-full" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
