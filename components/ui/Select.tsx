import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Select({ value, onChange, options, placeholder, className, id, error, ...rest }: {
  value: string; onChange: (v: string) => void; options: readonly { value: string; label: string }[]; placeholder?: string; className?: string; id?: string; error?: boolean;
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value">) {
  return (
    <div className={cn("relative", className)}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={cn("input cursor-pointer appearance-none pr-10", !value && "text-text-muted", error && "input-error")} {...rest}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value} className="text-text-primary">{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-secondary" />
    </div>
  );
}
