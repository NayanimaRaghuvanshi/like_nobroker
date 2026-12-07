export function SkeletonCard({ horizontal }: { horizontal?: boolean }) {
  if (horizontal) {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-3 md:flex-row" aria-hidden>
        <div className="skeleton h-48 w-full md:h-[180px] md:w-[240px] rounded-lg" />
        <div className="flex-1 space-y-3 py-2">
          <div className="skeleton h-6 w-40" />
          <div className="skeleton h-4 w-64" />
          <div className="skeleton h-4 w-48" />
          <div className="skeleton h-4 w-56" />
          <div className="flex gap-2 pt-4"><div className="skeleton h-9 w-28" /><div className="skeleton h-9 w-32" /></div>
        </div>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface" aria-hidden>
      <div className="skeleton h-48 rounded-none" />
      <div className="space-y-2 p-4">
        <div className="skeleton h-6 w-28" />
        <div className="skeleton h-4 w-36" />
        <div className="skeleton h-3 w-24" />
        <div className="skeleton h-4 w-32" />
        <div className="skeleton mt-3 h-10 w-full" />
      </div>
    </div>
  );
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2" aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton h-4" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}
