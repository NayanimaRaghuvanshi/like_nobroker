import { notFound } from "next/navigation";
import { localities } from "@/lib/db";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ city: string; locality: string }> }) {
  const { city, locality } = await params;
  if (!localities.get(city, locality)) notFound();
  return children;
}
