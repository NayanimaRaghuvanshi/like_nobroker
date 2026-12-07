"use client";
import { useState } from "react";

export function AboutProperty({ text }: { text: string | null }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  const long = text.length > 300;
  return (
    <section aria-labelledby="about-h">
      <h2 id="about-h" className="mb-3 text-lg lg:text-xl">About This Property</h2>
      <p className="whitespace-pre-line text-text-secondary">{long && !open ? `${text.slice(0, 300).trimEnd()}…` : text}</p>
      {long && <button onClick={() => setOpen(!open)} className="mt-2 text-sm font-medium text-primary hover:underline">{open ? "Read less" : "Read more"}</button>}
    </section>
  );
}
