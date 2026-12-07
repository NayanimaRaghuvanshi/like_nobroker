import { cn } from "@/lib/utils";

export function StatCard({ label, value, icon, delta, className }: { label: string; value: React.ReactNode; icon?: React.ReactNode; delta?: string; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-border bg-surface p-4 shadow-sm lg:p-5", className)}>
      <div className="flex items-center justify-between text-sm text-text-secondary">{label}{icon && <span className="text-primary">{icon}</span>}</div>
      <div className="mt-1 font-heading text-2xl font-semibold tabular-nums">{value}</div>
      {delta && <div className="mt-0.5 text-xs font-medium text-success">{delta}</div>}
    </div>
  );
}
