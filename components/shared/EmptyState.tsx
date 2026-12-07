import Link from "next/link";
import { cn } from "@/lib/utils";

const ILLUSTRATIONS = { search: "🔍", heart: "💜", inbox: "📭", home: "🏠", bell: "🔔", chart: "📊" } as const;

export function EmptyState({ illustration = "search", title, description, cta, children, className }: {
  illustration?: keyof typeof ILLUSTRATIONS;
  title: string;
  description?: string;
  cta?: { label: string; href?: string; onClick?: () => void };
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-xl border border-dashed border-border bg-surface px-6 py-14 text-center", className)}>
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary-light text-4xl" aria-hidden>
        {ILLUSTRATIONS[illustration]}
      </div>
      <h3 className="text-lg lg:text-xl">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-text-secondary">{description}</p>}
      {children}
      {cta && (cta.href ? (
        <Link href={cta.href} className="btn-primary mt-6">{cta.label}</Link>
      ) : (
        <button onClick={cta.onClick} className="btn-primary mt-6">{cta.label}</button>
      ))}
    </div>
  );
}
