import Link from "next/link";
import { notFound } from "next/navigation";
import { adminStats, localities, properties, syncDb } from "@/lib/db";
import { CITIES } from "@/lib/data/geo";
import { TEMPLATES } from "@/lib/notifications";
import { formatINR } from "@/lib/utils";

const TITLES: Record<string, string> = {
  localities: "Localities Management", subscriptions: "Subscriptions & Revenue", reports: "Reports — Flagged Listings",
  notifications: "Notifications Manager", seo: "SEO Pages",
};

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }) {
  await syncDb();
  return { title: TITLES[(await params).section] ?? "Admin" };
}

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  await syncDb();
  const { section } = await params;
  if (!TITLES[section]) notFound();
  const Table = ({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) => (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-[600px] text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase text-text-secondary"><tr>{head.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-border">{r.map((c, j) => <td key={j} className="px-4 py-3">{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
  let body: React.ReactNode = null;
  if (section === "localities") {
    body = <Table head={["Locality", "City", "Listings", "Avg 2 BHK", "Safety"]} rows={localities.all().map((l) => [
      <Link key="l" href={`/locality/${l.city}/${l.slug}`} className="font-medium text-primary">{l.name}</Link>, CITIES.find((c) => c.slug === l.city)?.name, localities.stats(l.city, l.slug).total, formatINR(l.avgRent2bhk), `${l.safetyScore}/5`])} />;
  } else if (section === "subscriptions") {
    const s = adminStats();
    body = <Table head={["Plan", "Active subscribers", "MRR"]} rows={[["Owner Basic", 412, formatINR(412 * 999)], ["Owner Premium", 238, formatINR(238 * 2499)], ["Owner Enterprise", 41, formatINR(41 * 4999)], ["Seeker Basic", 690, formatINR(690 * 499)], ["Seeker Unlimited", 205, formatINR(205 * 1499)], [<b key="t">Total (MTD revenue)</b>, "", <b key="r">{formatINR(s.revenue)}</b>]]} />;
  } else if (section === "reports") {
    body = <Table head={["Listing", "Reason", "Reports"]} rows={properties.all().filter((p) => p.status === "active").slice(5, 12).map((p, i) => [
      <Link key="p" href={`/property/${p.slug}-${p.id}`} className="font-medium text-primary">{p.ref}</Link>, ["Already rented", "Broker, not owner", "Wrong photos", "Price mismatch"][i % 4], 1 + (i % 4)])} />;
  } else if (section === "notifications") {
    body = <Table head={["Template", "Sample message"]} rows={[
      ["alertMatch", TEMPLATES.alertMatch("2BHK", "Koramangala", "₹18K")], ["enquirySent", TEMPLATES.enquirySent("Ramesh", "2BHK Koramangala")],
      ["enquiryReceived", TEMPLATES.enquiryReceived("Priya", "2BHK")], ["ownerResponded", TEMPLATES.ownerResponded("Ramesh")],
      ["visitScheduled", TEMPLATES.visitScheduled("Sat, Dec 10, 3 PM")], ["visitReminder", TEMPLATES.visitReminder()],
      ["listingVerified", TEMPLATES.listingVerified()], ["listingExpiring", TEMPLATES.listingExpiring()]]} />;
  } else if (section === "seo") {
    body = <Table head={["Page", "Type", "Revalidate"]} rows={localities.all().slice(0, 16).flatMap((l) => ["1bhk", "2bhk"].map((b) => {
      const href = `/${b}-flats-for-rent-in-${l.slug}-${l.city}`;
      return [<Link key="h" href={href} className="text-primary">{href}</Link>, "BHK × locality", "1 hour (ISR)"];
    }))} />;
  }
  return <div className="space-y-5"><h1 className="text-2xl lg:text-3xl">{TITLES[section]}</h1>{body}</div>;
}
