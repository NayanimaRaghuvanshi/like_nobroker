import { Badge } from "@/components/shared/Badge";
import { FURNISHING_ITEMS, furnishingLabel } from "@/lib/constants";
import type { Furnishing } from "@/lib/types";
import { cn } from "@/lib/utils";

export function FurnishingChecklist({ furnishing, items }: { furnishing: Furnishing; items: Record<string, number> }) {
  return (
    <section aria-labelledby="furn-h">
      <div className="mb-4 flex items-center gap-3">
        <h2 id="furn-h" className="text-lg lg:text-xl">Furnishing Details</h2>
        <Badge variant="new">{furnishingLabel(furnishing)}</Badge>
      </div>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 xl:grid-cols-4">
        {FURNISHING_ITEMS.map((it) => {
          const n = items[it.value] ?? 0;
          return (
            <li key={it.value} className={cn("flex items-center gap-2 text-sm", !n && "text-text-muted line-through")}>
              <span aria-hidden className={n ? "text-success" : ""}>{n ? "✅" : "❌"}</span>
              {it.label}{n > 1 ? ` (${n})` : ""}
              <span className="sr-only">{n ? "included" : "not included"}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
