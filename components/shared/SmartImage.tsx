"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * <img> with lazy loading. The branded gradient shows while the photo loads (hiding alt text
 * and the browser's broken-image icon) and replaces it if the photo fails.
 * `fallback="none"` renders nothing on failure (for decorative backgrounds).
 */
export function SmartImage({ src, alt, className, eager, sizes, fallback = "gradient" }: {
  src: string; alt: string; className?: string; eager?: boolean; sizes?: string; fallback?: "gradient" | "none";
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // The image may have finished (or failed) before hydration attached the handlers.
  useEffect(() => {
    const img = ref.current;
    if (img?.complete) {
      if (img.naturalWidth > 0) setLoaded(true);
      else setFailed(true);
    }
  }, [src]);

  if (failed || !src) {
    if (fallback === "none") return null;
    return (
      <div role="img" aria-label={alt} className={cn("flex items-center justify-center bg-gradient-to-br from-primary-light via-indigo-100 to-amber-50", className)}>
        <svg viewBox="0 0 24 24" className="h-10 w-10 text-primary/40" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 11 12 3l9 8v10H3z" /><path d="M9 21v-6h6v6" />
        </svg>
      </div>
    );
  }
  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={cn(
        "object-cover",
        !loaded && "text-[0px] text-transparent",
        !loaded && fallback === "gradient" && "bg-gradient-to-br from-primary-light via-indigo-100 to-amber-50",
        className,
      )}
    />
  );
}
