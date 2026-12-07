import { SkeletonCard, SkeletonText } from "@/components/shared/SkeletonCard";

export default function Loading() {
  return (
    <div className="container-ff py-8" aria-busy="true" aria-label="Loading">
      <div className="skeleton mb-6 h-8 w-72" />
      <div className="mb-8 max-w-xl"><SkeletonText lines={2} /></div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => <SkeletonCard key={i} />)}
      </div>
    </div>
  );
}
