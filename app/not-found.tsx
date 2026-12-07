import { EmptyState } from "@/components/shared/EmptyState";

export default function NotFound() {
  return (
    <div className="container-ff py-20">
      <EmptyState illustration="home" title="Page not found" description="The page you're looking for doesn't exist or the listing has been removed." cta={{ label: "Search Flats", href: "/flats-for-rent" }} />
    </div>
  );
}
