import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { enquiries, persistenceEnabled, properties, users, syncDb } from "@/lib/db";
import { LoginGate } from "@/components/auth/LoginGate";
import { OwnerDashboard } from "@/components/dashboard/OwnerDashboard";

export const metadata: Metadata = { title: "Owner Dashboard", robots: { index: false } };

const TABS = ["listings", "visits", "enquiries", "analytics", "billing"] as const;

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await syncDb();
  const user = await getCurrentUser();
  if (!user) return <LoginGate title="Owner Dashboard" message="Login with your phone number to manage your listings and enquiries." />;
  const { tab } = await searchParams;
  const active = (TABS as readonly string[]).includes(tab ?? "") ? (tab as (typeof TABS)[number]) : "listings";
  const received = enquiries.received(user.id).map((e) => {
    const s = users.byId(e.seekerId);
    return { ...e, property: properties.byId(e.propertyId), seeker: s ? { name: s.name, phone: s.phone } : null };
  });
  return (
    <OwnerDashboard
      tab={active}
      initialListings={properties.byOwner(user.id)}
      initialEnquiries={received}
      plan={user.subscriptionPlan}
      name={user.name ?? "there"}
      storageWarning={user.role === "admin" && !persistenceEnabled && process.env.NODE_ENV === "production"}
    />
  );
}
