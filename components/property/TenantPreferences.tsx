import { tenantLabel } from "@/lib/constants";
import type { Property } from "@/lib/types";

export function TenantPreferences({ p }: { p: Pick<Property, "preferredTenant" | "petsAllowed" | "nonVegAllowed" | "smokingAllowed"> }) {
  const rows = [
    ["👨‍👩‍👧‍👦", "Preferred Tenant", p.preferredTenant.map(tenantLabel).join(", ") || "Anyone"],
    ["🐾", "Pets", p.petsAllowed ? "Allowed" : "Not Allowed"],
    ["🍳", "Non-Veg", p.nonVegAllowed ? "Allowed" : "Not Preferred"],
    ["🚬", "Smoking", p.smokingAllowed ? "Allowed" : "Not Allowed Inside"],
  ];
  return (
    <section aria-labelledby="tenant-h" className="rounded-xl border border-warning/20 bg-warning-light p-5">
      <h2 id="tenant-h" className="mb-3 text-lg lg:text-xl">Tenant Preferences</h2>
      <ul className="space-y-2">
        {rows.map(([icon, k, v]) => (
          <li key={k} className="flex gap-3 text-sm">
            <span aria-hidden className="w-6 text-center">{icon}</span>
            <span className="text-text-secondary">{k}:</span>
            <span className="font-medium">{v}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
