import { cn } from "@/lib/utils";

export function Checkbox({ checked, onChange, label, type = "checkbox", name, className, count }: {
  checked: boolean; onChange: () => void; label: React.ReactNode; type?: "checkbox" | "radio"; name?: string; className?: string; count?: number;
}) {
  return (
    <label className={cn("flex min-h-[32px] cursor-pointer items-center gap-2.5 rounded-md px-1 text-sm hover:text-primary", className)}>
      <input type={type} name={name} checked={checked} onChange={onChange} className="h-4 w-4 shrink-0 cursor-pointer accent-primary" />
      <span className="flex-1">{label}</span>
      {count != null && <span className="text-xs text-text-muted">{count}</span>}
    </label>
  );
}
