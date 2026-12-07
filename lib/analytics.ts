/** Deterministic daily series derived from a listing's totals (demo analytics until event tracking is wired up). */
export function dailySeries(seed: number, days: number, totalViews: number, totalEnquiries: number) {
  const out: { date: string; views: number; enquiries: number; shortlists: number }[] = [];
  let s = seed % 233280;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const perDayViews = totalViews / 45;
  const perDayEnq = totalEnquiries / 45;
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    out.push({
      date: d.toISOString().slice(0, 10),
      views: Math.round(perDayViews * (0.4 + rnd() * 1.2)),
      enquiries: Math.round(perDayEnq * (0.2 + rnd() * 1.6)),
      shortlists: Math.round(perDayEnq * 0.6 * (0.2 + rnd() * 1.6)),
    });
  }
  return out;
}

export function seedFromId(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}
