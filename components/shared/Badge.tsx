import { cn } from "@/lib/utils";

const VARIANTS = {
  verified: "bg-success-light text-success",
  boosted: "bg-accent-light text-accent-hover",
  new: "bg-primary-light text-primary",
  active: "bg-success-light text-success",
  pending: "bg-warning-light text-warning",
  rejected: "bg-error-light text-error",
  deactivated: "bg-slate-100 text-text-secondary",
  rented: "bg-primary-light text-primary",
  neutral: "bg-slate-100 text-text-secondary",
} as const;

const ICONS: Partial<Record<keyof typeof VARIANTS, string>> = { verified: "✅", boosted: "⚡" };

export function Badge({ variant = "neutral", children, className, icon = true }: {
  variant?: keyof typeof VARIANTS; children: React.ReactNode; className?: string; icon?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", VARIANTS[variant], className)}>
      {icon && ICONS[variant] && <span aria-hidden>{ICONS[variant]}</span>}
      {children}
    </span>
  );
}

const STATUS_LABEL = { active: "🟢 Active", pending: "🟡 Pending Review", rejected: "🔴 Rejected", deactivated: "🔴 Deactivated", rented: "✅ Rented" } as const;
export function StatusBadge({ status }: { status: keyof typeof STATUS_LABEL }) {
  return <Badge variant={status} icon={false}>{STATUS_LABEL[status]}</Badge>;
}
