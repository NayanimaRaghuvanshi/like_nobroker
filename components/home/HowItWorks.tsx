"use client";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

const STEPS = {
  seekers: [
    ["Search Flats", "Browse thousands of verified, broker-free listings."],
    ["Filter & Shortlist", "Narrow down by budget, BHK, amenities and more."],
    ["Contact Owner", "WhatsApp or call the owner directly — no middlemen."],
    ["Move In!", "Visit, finalise the agreement and get your keys."],
  ],
  owners: [
    ["List Your Property", "Post your flat in under 5 minutes — completely free."],
    ["Add Photos & Details", "Real photos and clear details attract better tenants."],
    ["Get Enquiries", "Verified tenants reach you on WhatsApp or call."],
    ["Close Deal", "Schedule visits, pick your tenant and rent out faster."],
  ],
};

export function HowItWorks() {
  const [who, setWho] = useState<"seekers" | "owners">("seekers");
  return (
    <section className="bg-surface py-20" aria-labelledby="how-h">
      <div className="container-ff text-center">
        <h2 id="how-h">How FlatFinder Works</h2>
        <div className="mx-auto mt-6 inline-flex rounded-full bg-primary-light p-1" role="tablist">
          {(["seekers", "owners"] as const).map((k) => (
            <button key={k} role="tab" aria-selected={who === k} onClick={() => setWho(k)} className={cn("rounded-full px-5 py-2 text-sm font-semibold transition-colors", who === k ? "bg-primary text-white shadow-sm" : "text-primary")}>
              For {k === "seekers" ? "Seekers" : "Owners"}
            </button>
          ))}
        </div>
        <ol className="relative mt-12 grid gap-8 text-left xl:grid-cols-4 xl:text-center">
          <div aria-hidden className="absolute left-[12.5%] right-[12.5%] top-6 hidden border-t-2 border-dashed border-primary/30 xl:block" />
          {STEPS[who].map(([title, desc], i) => (
            <li key={title} className="relative flex gap-4 xl:flex-col xl:items-center">
              <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-white ring-8 ring-surface">{i + 1}</span>
              <div>
                <h3 className="text-lg lg:text-lg">{title}</h3>
                <p className="mt-1 text-sm text-text-secondary">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-col justify-center gap-3 md:flex-row">
          <Link href="/flats-for-rent" className="btn-primary">Search Flats →</Link>
          <Link href="/post-property" className="btn-secondary">Post Property — Free →</Link>
        </div>
      </div>
    </section>
  );
}
