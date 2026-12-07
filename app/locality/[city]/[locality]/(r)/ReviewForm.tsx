"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { api } from "@/lib/client-api";
import { toast } from "@/components/shared/Toast";
import { cn } from "@/lib/utils";

export function ReviewForm({ city, locality, name }: { city: string; locality: string; name: string }) {
  const router = useRouter();
  const requireAuth = useAuthStore((s) => s.requireAuth);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [duration, setDuration] = useState("1 year");
  const [busy, setBusy] = useState(false);

  if (!open) return <button onClick={() => requireAuth(() => setOpen(true))} className="btn-secondary mt-6">✍️ Write a review of {name}</button>;

  return (
    <form className="mt-6 max-w-xl space-y-3 rounded-xl border border-border bg-surface p-5" onSubmit={async (e) => {
      e.preventDefault();
      if (!rating) return toast("Pick a star rating", "error");
      if (text.trim().length < 10) return toast("Please write at least 10 characters", "error");
      setBusy(true);
      try {
        await api(`/api/localities/${city}/${locality}/reviews`, { method: "POST", json: { rating, text, livedDuration: duration } });
        toast("Thanks for your review!", "success");
        setOpen(false); setText(""); setRating(0);
        router.refresh();
      } catch (err) { toast((err as Error).message, "error"); } finally { setBusy(false); }
    }}>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => <button type="button" role="radio" aria-checked={rating === n} aria-label={`${n} stars`} key={n} onClick={() => setRating(n)} className={cn("text-3xl", n <= rating ? "text-accent" : "text-border-hover")}>★</button>)}
      </div>
      <textarea className="input" rows={4} maxLength={1000} placeholder={`What's it like living in ${name}?`} value={text} onChange={(e) => setText(e.target.value)} />
      <select aria-label="How long did you live here" className="input" value={duration} onChange={(e) => setDuration(e.target.value)}>
        {["< 6 months", "6 months", "1 year", "2 years", "3+ years"].map((d) => <option key={d}>{d}</option>)}
      </select>
      <div className="flex gap-2"><button className="btn-primary" disabled={busy}>Submit review</button><button type="button" onClick={() => setOpen(false)} className="btn-secondary">Cancel</button></div>
    </form>
  );
}
