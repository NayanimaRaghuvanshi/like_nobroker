"use client";
import { Share2 } from "lucide-react";
import { toast } from "@/components/shared/Toast";
import { cn } from "@/lib/utils";

export function ShareButton({ url, title, className, withLabel }: { url: string; title: string; className?: string; withLabel?: boolean }) {
  async function share(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const full = new URL(url, window.location.origin).toString();
    if (navigator.share) {
      try { await navigator.share({ title, url: full }); } catch { /* cancelled */ }
    } else {
      await navigator.clipboard.writeText(full);
      toast("Link copied to clipboard", "success");
    }
  }
  return (
    <button aria-label="Share" onClick={share} className={cn("flex items-center justify-center gap-1.5 rounded-full bg-white/95 shadow-sm hover:bg-white", withLabel ? "px-3 py-2 text-sm font-medium" : "h-9 w-9", className)}>
      <Share2 className="h-[18px] w-[18px]" /> {withLabel && "Share"}
    </button>
  );
}
