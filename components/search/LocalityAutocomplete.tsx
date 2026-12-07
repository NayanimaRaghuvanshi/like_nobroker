"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { CITIES, LOCALITY_SEED } from "@/lib/data/geo";
import { cn, slugify } from "@/lib/utils";

export interface LocalityOption { city: string; cityName: string; name: string; slug: string; lat: number; lng: number; pin: string }

export const ALL_LOCALITIES: LocalityOption[] = CITIES.flatMap((c) =>
  LOCALITY_SEED[c.slug].map(([name, lat, lng, , pin]) => ({ city: c.slug, cityName: c.name, name, slug: slugify(name), lat, lng, pin })),
);

function Highlight({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0 || !q) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="bg-transparent font-semibold text-primary">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

/**
 * Locality autocomplete: 150ms debounce, opens after 2 chars, highlights the
 * match, full keyboard navigation. Backed by the local locality index
 * (swap for Google Places Autocomplete in production).
 */
export function LocalityAutocomplete({ city, value, onSelect, onTextChange, placeholder = "Search locality, area...", className, inputClassName, id, error }: {
  city?: string; value: string; onSelect: (l: LocalityOption) => void; onTextChange?: (t: string) => void;
  placeholder?: string; className?: string; inputClassName?: string; id?: string; error?: boolean;
}) {
  const [text, setText] = useState(value);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setText(value), [value]);
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 150);
    return () => clearTimeout(t);
  }, [text]);
  useEffect(() => {
    const close = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const results = useMemo(() => {
    if (q.length < 2) return [];
    const ql = q.toLowerCase();
    return ALL_LOCALITIES.filter((l) => (!city || l.city === city) && (l.name.toLowerCase().includes(ql) || l.pin.startsWith(ql)))
      .sort((a, b) => Number(b.name.toLowerCase().startsWith(ql)) - Number(a.name.toLowerCase().startsWith(ql)))
      .slice(0, 8);
  }, [q, city]);

  const choose = (l: LocalityOption) => { setText(l.name); setOpen(false); onSelect(l); };

  return (
    <div ref={box} className={cn("relative", className)}>
      <input
        id={id}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-autocomplete="list"
        aria-controls={id ? `${id}-list` : undefined}
        value={text}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => { setText(e.target.value); setOpen(true); setActive(0); onTextChange?.(e.target.value); }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!results.length) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % results.length); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length); }
          else if (e.key === "Enter" && open) { e.preventDefault(); choose(results[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
        className={cn("input", error && "input-error", inputClassName)}
      />
      {open && results.length > 0 && (
        <ul id={id ? `${id}-list` : undefined} role="listbox" className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-xl border border-border bg-surface py-1 shadow-xl animate-slide-down">
          {results.map((l, i) => (
            <li key={`${l.city}-${l.slug}`} role="option" aria-selected={i === active}
              onMouseDown={(e) => { e.preventDefault(); choose(l); }} onMouseEnter={() => setActive(i)}
              className={cn("flex cursor-pointer items-center gap-2 px-3 py-2.5 text-sm", i === active && "bg-primary-light")}>
              <MapPin className="h-4 w-4 shrink-0 text-text-muted" />
              <span className="flex-1"><Highlight text={l.name} q={q} /></span>
              <span className="text-xs text-text-muted">{l.cityName}</span>
            </li>
          ))}
        </ul>
      )}
      {open && q.length >= 2 && results.length === 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-xl border border-border bg-surface px-3 py-3 text-sm text-text-secondary shadow-xl">No matching localities</div>
      )}
    </div>
  );
}
