import { notFound } from "next/navigation";
import { cities } from "@/lib/db";

export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ city: string }> }) {
  if (!cities.get((await params).city)) notFound();
  return children;
}
