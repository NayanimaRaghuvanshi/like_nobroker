"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { SocialIcon } from "@/components/shared/Social";
import { shareOnWhatsAppLink } from "@/lib/whatsapp";

export function PublishSuccess() {
  const sp = useSearchParams();
  const id = sp.get("id");
  const slug = sp.get("slug");
  const url = id && slug ? `/property/${slug}-${id}` : "/dashboard/owner";

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void import("canvas-confetti").then(({ default: confetti }) => {
      confetti({ particleCount: 140, spread: 80, origin: { y: 0.6 }, colors: ["#6366F1", "#F59E0B", "#10B981"] });
      setTimeout(() => confetti({ particleCount: 80, angle: 60, spread: 60, origin: { x: 0 } }), 300);
      setTimeout(() => confetti({ particleCount: 80, angle: 120, spread: 60, origin: { x: 1 } }), 500);
    });
  }, []);

  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <div className="text-6xl" aria-hidden>🎉</div>
      <h1 className="mt-4">Your listing is live!</h1>
      <p className="mt-3 text-text-secondary">Your listing will be reviewed for the ✅ badge within 24 hours.</p>
      <div className="mt-8 rounded-xl border border-border bg-surface p-6 text-left">
        <h2 className="text-lg lg:text-lg">What&apos;s next?</h2>
        <div className="mt-4 space-y-3">
          <Link href={url} className="btn-primary w-full">View your listing</Link>
          <a href={shareOnWhatsAppLink(typeof window === "undefined" ? url : `${window.location.origin}${url}`, "Check out my flat for rent on FlatFinder:")} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] px-6 py-3 text-white hover:bg-[#1ebe5b]">
            <SocialIcon name="WhatsApp" className="h-5 w-5" /> Share on WhatsApp
          </a>
          <Link href="/post-property?step=1" className="btn-secondary w-full">Post another property</Link>
        </div>
      </div>
      <Link href="/dashboard/owner" className="mt-6 inline-block font-medium text-primary hover:underline">Go to Owner Dashboard →</Link>
    </div>
  );
}
