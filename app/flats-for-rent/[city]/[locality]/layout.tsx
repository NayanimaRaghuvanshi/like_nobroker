import { notFound } from "next/navigation";
import { localities, syncDb } from "@/lib/db";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ city: string; locality: string }> }) {
  await syncDb();
  const { city, locality } = await params;
  if (!localities.get(city, locality)) notFound();
  return children;
}
