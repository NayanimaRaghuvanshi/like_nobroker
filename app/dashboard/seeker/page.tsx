import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { alerts, enquiries, properties, shortlists, syncDb } from "@/lib/db";
import { LoginGate } from "@/components/auth/LoginGate";
import { SeekerDashboard } from "@/components/dashboard/SeekerDashboard";

export const metadata: Metadata = { title: "My Shortlist & Alerts", robots: { index: false } };

const TABS = ["shortlisted", "contacted", "alerts", "compare", "preferences"] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await syncDb();
  const user = await getCurrentUser();
  if (!user) return <LoginGate title="Your Shortlist" message="Login to see your saved homes, enquiries and search alerts." />;
  const { tab } = await searchParams;
  const active = (TABS as readonly string[]).includes(tab ?? "") ? (tab as (typeof TABS)[number]) : "shortlisted";
  return (
    <SeekerDashboard
      tab={active}
      shortlist={shortlists.list(user.id)}
      sent={enquiries.sent(user.id).map((e) => ({ ...e, property: properties.byId(e.propertyId) }))}
      alerts={alerts.list(user.id).map((a) => ({ ...a, matchCount: alerts.matches(a).length }))}
    />
  );
}
