"use client";

import { useEffect, useRef, useMemo } from "react";
import type L from "leaflet";

interface Salon {
  id: string;
  name: string;
  city: string;
  address: string;
}

interface Props {
  salons: Salon[];
}

const CITY_COORDINATES: Record<string, [number, number]> = {
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  bangalore: [12.9716, 77.5946],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  pune: [18.5204, 73.8567],
  ahmedabad: [23.0225, 72.5714],
  bhavnagar: [21.7645, 72.1519],
  surat: [21.1702, 72.8311],
  default: [20.5937, 78.9629],
};

const defaultSalons: Salon[] = [
  { id: "demo-1", name: "Example: The Style Studio", city: "Mumbai", address: "Mumbai, Maharashtra" },
  { id: "demo-2", name: "Example: Luxe Cuts", city: "Delhi", address: "Delhi, India" },
  { id: "demo-3", name: "Example: Crown Barbershop", city: "Bangalore", address: "Bangalore, Karnataka" },
  { id: "demo-4", name: "Example: Royal Cuts", city: "Hyderabad", address: "Hyderabad, Telangana" },
  { id: "demo-5", name: "Example: Elite Salon", city: "Chennai", address: "Chennai, Tamil Nadu" },
];

export default function SalonsMap({ salons }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const leafletRef = useRef<typeof L | null>(null);

  const getCoords = (city: string): [number, number] => {
    const key = city.toLowerCase().trim();
    return CITY_COORDINATES[key] || CITY_COORDINATES.default;
  };

  const displaySalons = useMemo(
    () => (salons.length > 0 ? salons : defaultSalons),
    [salons]
  );

  const displaySalonsRef = useRef(displaySalons);
  displaySalonsRef.current = displaySalons;

  const isDemo = salons.length === 0;

  const updateMarkers = (leaflet: typeof L, layerGroup: L.LayerGroup, salonsToDisplay: Salon[]) => {
    layerGroup.clearLayers();

    const orangeIcon = leaflet.divIcon({
      className: "",
      html: `<div style="
        width: 32px;
        height: 32px;
        background: #E8714A;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
      popupAnchor: [0, -32],
    });

    salonsToDisplay.forEach((salon) => {
      const coords = getCoords(salon.city);
      const linkHref = salon.id.startsWith("demo-") ? "/register" : `/salon/${salon.id}`;
      leaflet
        .marker(coords, { icon: orangeIcon })
        .addTo(layerGroup)
        .bindPopup(`
          <div style="padding: 8px; min-width: 150px;">
            <p style="font-weight: bold; color: #111; margin: 0 0 4px 0;">${salon.name}</p>
            <p style="color: #666; font-size: 12px; margin: 0 0 8px 0;">📍 ${salon.city}</p>
            <a href="${linkHref}" style="
              display: block;
              background: #E8714A;
              color: white;
              text-align: center;
              padding: 6px 12px;
              border-radius: 8px;
              font-size: 12px;
              text-decoration: none;
              font-weight: 500;
            ">Book Now</a>
          </div>
        `);
    });
  };

  useEffect(() => {
    let isCancelled = false;

    // Only initialize if container exists and map instance does not already exist
    if (!mapRef.current || mapInstanceRef.current) return;

    const initMap = async () => {
      const leaflet = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      // Guard against race conditions during unmount/remount
      if (isCancelled || !mapRef.current || mapInstanceRef.current) return;

      leafletRef.current = leaflet;

      // Fix default icon paths — Leaflet's internal _getIconUrl is not in the public type
      delete (leaflet.Icon.Default.prototype as L.Icon.Default & { _getIconUrl?: unknown })._getIconUrl;
      leaflet.Icon.Default.mergeOptions({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = leaflet.map(mapRef.current, {
        center: [20.5937, 78.9629],
        zoom: 5,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const markersGroup = leaflet.layerGroup().addTo(map);
      markersLayerRef.current = markersGroup;
      mapInstanceRef.current = map;

      updateMarkers(leaflet, markersGroup, displaySalonsRef.current);

      map.invalidateSize();
    };

    initMap();

    return () => {
      isCancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      markersLayerRef.current = null;
      leafletRef.current = null;
    };
  }, []);

  // Update markers when displaySalons updates without re-initializing the entire map
  useEffect(() => {
    if (leafletRef.current && markersLayerRef.current) {
      updateMarkers(leafletRef.current, markersLayerRef.current, displaySalons);
    }
  }, [displaySalons]);

  return (
    <div className="relative">
      {isDemo && (
        <div className="absolute top-3 left-3 z-[1000]">
          <span className="inline-block px-3 py-1 bg-yellow-500/90 text-black rounded-full text-xs font-medium shadow-lg">
            ✦ Example locations — real salons will appear on the map once partners join
          </span>
        </div>
      )}
      <div className="rounded-2xl overflow-hidden border border-white/10 relative" style={{ height: "450px" }}>
        <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
      </div>
    </div>
  );
}