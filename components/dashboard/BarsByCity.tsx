export function BarsByCity({ data }: { data: { city: string; listings: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.listings));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.city} className="text-sm">
          <div className="mb-1 flex justify-between"><span>{d.city}</span><span className="font-semibold tabular-nums">{d.listings}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-primary-light"><div className="h-full rounded-full bg-primary" style={{ width: `${(d.listings / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
