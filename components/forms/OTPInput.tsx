"use client";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** 6 controlled digit boxes: auto-advance, backspace to previous, paste to fill, auto-submit. */
export function OTPInput({ value, onChange, onComplete, error, length = 6, disabled }: {
  value: string; onChange: (v: string) => void; onComplete?: (v: string) => void; error?: boolean; length?: number; disabled?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  useEffect(() => { refs.current[0]?.focus(); }, []);

  const commit = (next: string, focus: number) => {
    const v = next.replace(/\D/g, "").slice(0, length);
    onChange(v);
    refs.current[Math.min(focus, length - 1)]?.focus();
    if (v.length === length) onComplete?.(v);
  };

  return (
    <div className="flex justify-between gap-2" role="group" aria-label="One-time password">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          value={d}
          disabled={disabled}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          aria-label={`Digit ${i + 1}`}
          className={cn(
            "h-12 w-11 rounded-lg border text-center text-xl font-semibold tabular-nums outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 md:h-14 md:w-12",
            error ? "border-error" : d ? "border-primary bg-primary-light/40" : "border-border",
          )}
          onChange={(e) => {
            const ch = e.target.value.replace(/\D/g, "");
            if (!ch) return;
            if (ch.length > 1) return commit(ch, ch.length); // autofill
            const arr = digits.slice();
            arr[i] = ch.slice(-1);
            commit(arr.join(""), i + 1);
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace") {
              e.preventDefault();
              const arr = digits.slice();
              if (arr[i]) { arr[i] = ""; commit(arr.join(""), i); }
              else if (i > 0) { arr[i - 1] = ""; commit(arr.join(""), i - 1); }
            } else if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus();
            else if (e.key === "ArrowRight" && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text").replace(/\D/g, "");
            if (text) commit(text, text.length);
          }}
          onFocus={(e) => e.target.select()}
        />
      ))}
    </div>
  );
}
