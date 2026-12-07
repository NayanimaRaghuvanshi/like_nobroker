import { Badge } from "@/components/shared/Badge";
import { PropertyGallery } from "./PropertyGallery";
import { QuickFacts } from "./QuickFacts";
import { RentBreakdown } from "./RentBreakdown";
import { FurnishingChecklist } from "./FurnishingChecklist";
import { AmenityGrid } from "./AmenityGrid";
import { TenantPreferences } from "./TenantPreferences";
import { NearbyPlaces } from "./NearbyPlaces";
import { AboutProperty } from "./AboutProperty";
import { bhkLabel, propertyTypeLabel } from "@/lib/constants";
import type { Locality, Property } from "@/lib/types";
import { floorLabel, formatNumber, propertyUrl, timeAgoLong, titleCase } from "@/lib/utils";

export function propertyTitle(p: Pick<Property, "bhkType" | "propertyType" | "locality">) {
  return `${bhkLabel(p.bhkType)} ${propertyTypeLabel(p.propertyType)} for Rent in ${titleCase(p.locality)}`;
}

/** Main column of the property page; also rendered read-only as the Post Property preview. */
export function PropertyDetail({ p, nearby, readOnly, header }: { p: Property; nearby: Locality["nearby"]; readOnly?: boolean; header?: React.ReactNode }) {
  const title = propertyTitle(p);
  return (
    <div className="space-y-8">
      <PropertyGallery id={p.id} photos={p.photos} title={title} url={propertyUrl(p)} videoUrl={p.videoUrl} floorPlanUrl={p.floorPlanUrl} readOnly={readOnly} />
      <div className="space-y-8 px-4 md:px-0">
        <header>
          <h1 className="text-2xl lg:text-[28px] lg:leading-9">{title}</h1>
          <p className="mt-1 text-text-secondary">{p.societyName ? `${p.societyName} • ` : ""}{floorLabel(p.floorNumber, p.totalFloors)} • {formatNumber(p.builtUpArea)} sq.ft</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-text-secondary">
            {p.isVerified ? <Badge variant="verified">Verified</Badge> : <Badge variant="pending" icon={false}>⏳ Verification pending</Badge>}
            {p.isBoosted && <Badge variant="boosted">Featured</Badge>}
            <span>• Posted {timeAgoLong(p.createdAt)}</span>
            <span>• {formatNumber(p.viewCount)} views</span>
          </div>
          {header}
        </header>
        <QuickFacts p={p} />
        <RentBreakdown rent={p.monthlyRent} maintenance={p.maintenance} maintenanceIncluded={p.maintenanceIncluded} deposit={p.securityDeposit} lockInMonths={p.lockInMonths} parking={p.parking} />
        <FurnishingChecklist furnishing={p.furnishing} items={p.furnishingItems} />
        <section aria-labelledby="amen-h">
          <h2 id="amen-h" className="mb-4 text-lg lg:text-xl">Society Amenities</h2>
          <AmenityGrid amenities={p.amenities} />
        </section>
        <TenantPreferences p={p} />
        <NearbyPlaces lat={p.lat} lng={p.lng} nearby={nearby} localityName={titleCase(p.locality)} />
        <AboutProperty text={p.description} />
      </div>
    </div>
  );
}
