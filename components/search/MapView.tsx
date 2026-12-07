"use client";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";
import type { Map as LMap, LayerGroup, Polygon } from "leaflet";
import { Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** HTML for the popup card (already escaped by the caller). */
  popup?: string;
}

type LatLng = { lat: number; lng: number };

function pointInPolygon(pt: LatLng, poly: LatLng[]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.lng > pt.lng !== b.lng > pt.lng && pt.lat < ((b.lat - a.lat) * (pt.lng - a.lng)) / (b.lng - a.lng) + a.lat) inside = !inside;
  }
  return inside;
}

/** Grid clustering — cell size shrinks as zoom grows; clusters disappear from zoom 14. */
function cluster(markers: MapMarker[], zoom: number) {
  if (zoom >= 14) return markers.map((m) => ({ ...m, count: 1, members: [m] }));
  const cell = 0.5 / Math.pow(2, zoom - 8);
  const groups = new Map<string, MapMarker[]>();
  for (const m of markers) {
    const key = `${Math.floor(m.lat / cell)}:${Math.floor(m.lng / cell)}`;
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  return [...groups.values()].map((g) => ({
    ...g[0],
    lat: g.reduce((s, m) => s + m.lat, 0) / g.length,
    lng: g.reduce((s, m) => s + m.lng, 0) / g.length,
    count: g.length,
    members: g,
  }));
}

/**
 * OpenStreetMap + Leaflet map with price-label markers, clustering and a
 * polygon "draw to search" tool. Swap the tile layer for Google Maps when a
 * NEXT_PUBLIC_GOOGLE_MAPS_KEY is available.
 */
export function MapView({ markers, center, zoom = 12, className, draw, onPolygon, single, onMarkerClick, draggable, onDrag }: {
  markers: MapMarker[];
  center: LatLng;
  zoom?: number;
  className?: string;
  draw?: boolean;
  onPolygon?: (ids: string[] | null) => void;
  /** Single plain pin (property location). */
  single?: boolean;
  onMarkerClick?: (id: string) => void;
  draggable?: boolean;
  onDrag?: (p: LatLng) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const layer = useRef<LayerGroup | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const [ready, setReady] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(zoom);
  const [drawing, setDrawing] = useState(false);
  const [poly, setPoly] = useState<LatLng[]>([]);
  const polyLayer = useRef<Polygon | null>(null);
  const markersRef = useRef(markers);
  markersRef.current = markers;
  const onDragRef = useRef(onDrag);
  onDragRef.current = onDrag;

  // Init once.
  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then((leaflet) => {
      if (cancelled || !el.current || map.current) return;
      L.current = leaflet;
      const m = leaflet.map(el.current, { zoomControl: true, scrollWheelZoom: !single }).setView([center.lat, center.lng], zoom);
      leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(m);
      layer.current = leaflet.layerGroup().addTo(m);
      m.on("zoomend", () => setZoomLevel(m.getZoom()));
      map.current = m;
      setReady(true);
    });
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recenter when the center prop changes.
  useEffect(() => {
    if (ready) map.current?.setView([center.lat, center.lng], map.current.getZoom());
  }, [center.lat, center.lng, ready]);

  // Draw markers.
  useEffect(() => {
    const leaflet = L.current;
    if (!ready || !leaflet || !layer.current) return;
    layer.current.clearLayers();
    if (single) {
      const pin = leaflet.divIcon({
        className: "",
        html: `<div style="transform:translate(-50%,-100%);font-size:34px;line-height:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.3))">📍</div>`,
      });
      for (const m of markers) {
        const mk = leaflet.marker([m.lat, m.lng], { icon: pin, draggable }).addTo(layer.current);
        if (draggable) mk.on("dragend", () => { const p = mk.getLatLng(); onDragRef.current?.({ lat: p.lat, lng: p.lng }); });
      }
      return;
    }
    for (const c of cluster(markers, zoomLevel)) {
      const isCluster = c.count > 1;
      const icon = leaflet.divIcon({
        className: "",
        html: isCluster
          ? `<div style="transform:translate(-50%,-50%)" class="flex h-10 w-10 items-center justify-center rounded-full border-4 border-primary/30 bg-primary text-sm font-bold text-white shadow-lg">${c.count}</div>`
          : `<div style="transform:translate(-50%,-100%)" class="whitespace-nowrap rounded-full border-2 border-white bg-primary px-2.5 py-1 text-xs font-bold text-white shadow-lg hover:bg-accent">${c.label}</div>`,
      });
      const mk = leaflet.marker([c.lat, c.lng], { icon, riseOnHover: true }).addTo(layer.current);
      if (isCluster) mk.on("click", () => map.current?.setView([c.lat, c.lng], Math.min(16, zoomLevel + 2)));
      else {
        if (c.popup) mk.bindPopup(c.popup, { maxWidth: 260, minWidth: 220, className: "ff-popup" });
        if (onMarkerClick) mk.on("click", () => onMarkerClick(c.id));
      }
    }
  }, [markers, zoomLevel, ready, single, onMarkerClick, draggable]);

  // Polygon draw mode.
  useEffect(() => {
    const m = map.current;
    const leaflet = L.current;
    if (!m || !leaflet) return;
    if (!drawing) return;
    m.getContainer().style.cursor = "crosshair";
    const onClick = (e: { latlng: LatLng }) => setPoly((p) => [...p, { lat: e.latlng.lat, lng: e.latlng.lng }]);
    m.on("click", onClick);
    m.doubleClickZoom.disable();
    return () => {
      m.off("click", onClick);
      m.getContainer().style.cursor = "";
      m.doubleClickZoom.enable();
    };
  }, [drawing]);

  useEffect(() => {
    const m = map.current;
    const leaflet = L.current;
    if (!m || !leaflet) return;
    polyLayer.current?.remove();
    if (poly.length >= 2) polyLayer.current = leaflet.polygon(poly.map((p) => [p.lat, p.lng]), { color: "#6366F1", weight: 2, fillOpacity: 0.12 }).addTo(m);
  }, [poly]);

  function finishDrawing() {
    setDrawing(false);
    if (poly.length < 3) { setPoly([]); onPolygon?.(null); return; }
    onPolygon?.(markersRef.current.filter((mk) => pointInPolygon(mk, poly)).map((mk) => mk.id));
  }

  return (
    <div className={cn("relative isolate overflow-hidden rounded-xl border border-border bg-slate-100", className)}>
      <div ref={el} className="h-full w-full" />
      {!ready && <div className="absolute inset-0 flex items-center justify-center text-sm text-text-secondary">Loading map…</div>}
      {draw && (
        <div className="absolute left-14 top-3 z-[500] flex gap-2">
          {!drawing ? (
            <button onClick={() => { setPoly([]); setDrawing(true); }} className="btn btn-sm bg-white px-3 text-text-primary shadow-md hover:text-primary">
              <Pencil className="h-4 w-4" /> Draw area
            </button>
          ) : (
            <>
              <span className="rounded-lg bg-white px-3 py-2 text-xs shadow-md">Click to add points ({poly.length})</span>
              <button onClick={finishDrawing} className="btn-primary btn-sm shadow-md">Search this area</button>
            </>
          )}
          {!drawing && poly.length > 2 && (
            <button onClick={() => { setPoly([]); onPolygon?.(null); }} className="btn btn-sm bg-white px-3 text-error shadow-md"><X className="h-4 w-4" /> Clear area</button>
          )}
        </div>
      )}
    </div>
  );
}
