import type { Metadata } from "next";
import { Suspense } from "react";
import { PostPropertyForm } from "@/components/forms/PostPropertyForm";

export const metadata: Metadata = {
  title: "Post Your Property for Rent — Free",
  description: "List your flat for rent on FlatFinder for free. Reach thousands of verified tenants with zero brokerage.",
};

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-16"><div className="skeleton h-96 rounded-xl" /></div>}>
      <PostPropertyForm />
    </Suspense>
  );
}
