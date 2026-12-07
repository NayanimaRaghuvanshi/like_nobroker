"use client";
import { Children, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Horizontal snap carousel with arrows + dot pagination. Slide width is set by
 * `itemClassName` (e.g. 3 visible on desktop, 1.2 on mobile for a peek effect).
 */
export function Carousel({ children, itemClassName = "w-[83%] md:w-[48%] xl:w-[calc(33.333%-11px)]", autoPlay, className, label }: {
  children: React.ReactNode; itemClassName?: string; autoPlay?: number; className?: string; label?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [paused, setPaused] = useState(false);
  const items = Children.toArray(children);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => setPages(Math.max(1, Math.round(el.scrollWidth / el.clientWidth)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.length]);

  const scrollToPage = (p: number) => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: Math.min(max, p * el.clientWidth), behavior: "smooth" });
  };

  useEffect(() => {
    if (!autoPlay || paused || pages < 2) return;
    const t = setInterval(() => scrollToPage((page + 1) % pages), autoPlay);
    return () => clearInterval(t);
  }, [autoPlay, paused, page, pages]);

  return (
    <div className={cn("relative", className)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} aria-roledescription="carousel" aria-label={label}>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
          setPage(atEnd ? pages - 1 : Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 no-scrollbar md:mx-0 md:scroll-px-0 md:px-0"
      >
        {items.map((c, i) => (
          <div key={i} className={cn("shrink-0 snap-start", itemClassName)}>{c}</div>
        ))}
      </div>
      {pages > 1 && (
        <>
          <button aria-label="Previous" onClick={() => scrollToPage(page - 1)} disabled={page === 0} className="absolute -left-5 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface shadow-md transition hover:text-primary disabled:opacity-0 xl:flex">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button aria-label="Next" onClick={() => scrollToPage(page + 1)} disabled={page >= pages - 1} className="absolute -right-5 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-surface shadow-md transition hover:text-primary disabled:opacity-0 xl:flex">
            <ChevronRight className="h-5 w-5" />
          </button>
          <div className="mt-4 flex justify-center gap-1.5">
            {Array.from({ length: pages }, (_, i) => (
              <button key={i} aria-label={`Go to slide ${i + 1}`} onClick={() => scrollToPage(i)} className={cn("h-2 rounded-full transition-all", i === page ? "w-6 bg-primary" : "w-2 bg-border-hover")} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
