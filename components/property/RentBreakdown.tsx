import { formatINR } from "@/lib/utils";

export function RentBreakdown({ rent, maintenance, maintenanceIncluded, deposit, lockInMonths, parking }: {
  rent: number; maintenance: number; maintenanceIncluded: boolean; deposit: number; lockInMonths: number; parking: string;
}) {
  const maint = maintenanceIncluded || !maintenance ? 0 : maintenance;
  const months = deposit && rent ? Math.round(deposit / rent) : 0;
  const Row = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
    <div className={strong ? "flex justify-between py-2 font-bold text-primary" : "flex justify-between py-1.5 text-sm"}>
      <dt className={strong ? "" : "text-text-secondary"}>{k}</dt>
      <dd className="tabular-nums text-right">{v}</dd>
    </div>
  );
  return (
    <section className="rounded-xl bg-primary-light p-6" aria-labelledby="rent-h">
      <h2 id="rent-h" className="mb-3 text-lg lg:text-xl">Rent Breakdown</h2>
      <dl>
        <Row k="Monthly Rent" v={formatINR(rent)} />
        <Row k="Maintenance" v={maint ? formatINR(maint) : "Included"} />
        <Row k="Electricity" v="As per usage" />
        <Row k="Water" v="Included" />
        <Row k="Parking" v={parking === "none" ? "Not available" : "Included"} />
        <div className="my-2 border-t border-primary/20" />
        <Row k="Total Monthly (est.)" v={`${formatINR(rent + maint)} + electricity`} strong />
        <div className="my-2 border-t border-primary/20" />
        <Row k="Security Deposit" v={`${formatINR(deposit)}${months ? ` (${months} month${months > 1 ? "s" : ""})` : ""}`} />
        <Row k="Lock-in Period" v={lockInMonths ? `${lockInMonths} months` : "None"} />
        <Row k="Agreement Duration" v="11 months" />
        <Row k="Notice Period" v="1 month" />
      </dl>
    </section>
  );
}
