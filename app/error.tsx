"use client";
import { EmptyState } from "@/components/shared/EmptyState";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-ff py-20">
      <EmptyState illustration="inbox" title="Something went wrong" description="Please try again. If the problem continues, contact support." cta={{ label: "Try again", onClick: reset }} />
    </div>
  );
}
