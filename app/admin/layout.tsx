import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { LoginGate } from "@/components/auth/LoginGate";
import { AdminNav } from "./AdminNav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | FlatFinder" }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) return <LoginGate title="Admin Panel" message="Login with an admin phone number (set ADMIN_PHONES in your environment variables)." />;
  if (user.role !== "admin") {
    return <div className="container-ff py-24 text-center"><h1 className="text-2xl lg:text-3xl">403 — Admins only</h1><p className="mt-2 text-text-secondary">Your account doesn&apos;t have access to the admin panel.</p></div>;
  }
  return (
    <div className="min-h-screen bg-bg xl:grid xl:grid-cols-[240px_1fr]">
      <AdminNav />
      <div className="min-w-0 p-4 md:p-8">{children}</div>
    </div>
  );
}
