"use client";

import { useEffect, useRef } from "react";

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

const defaultSalons = [
  { id: "1", name: "The Style Studio", city: "Mumbai", address: "Mumbai, Maharashtra" },
  { id: "2", name: "Luxe Cuts", city: "Delhi", address: "Delhi, India" },
  { id: "3", name: "Crown Barbershop", city: "Bangalore", address: "Bangalore, Karnataka" },
  { id: "4", name: "Royal Cuts", city: "Hyderabad", address: "Hyderabad, Telangana" },
  { id: "5", name: "Elite Salon", city: "Chennai", address: "Chennai, Tamil Nadu" },
];

export default function SalonsMap({ salons }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  const getCoords = (city: string): [number, number] => {
    const key = city.toLowerCase().trim();
    return CITY_COORDINATES[key] || CITY_COORDINATES.default;
  };

  const displaySalons = salons.length > 0 ? salons : defaultSalons;

  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const initMap = async () => {
      const L = (await import("leaflet")).default;
      await import("leaflet/dist/leaflet.css");

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = L.map(mapRef.current!, {
        center: [20.5937, 78.9629],
        zoom: 5,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      const orangeIcon = L.divIcon({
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

      displaySalons.forEach((salon) => {
        const coords = getCoords(salon.city);
        L.marker(coords, { icon: orangeIcon })
          .addTo(map)
          .bindPopup(`
            <div style="padding: 8px; min-width: 150px;">
              <p style="font-weight: bold; color: #111; margin: 0 0 4px 0;">${salon.name}</p>
              <p style="color: #666; font-size: 12px; margin: 0 0 8px 0;">📍 ${salon.city}</p>
              <a href="/register" style="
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

      mapInstanceRef.current = map;

      setTimeout(() => {
        map.invalidateSize();
      }, 100);
    };

    initMap();

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="rounded-2xl overflow-hidden border border-white/10 relative" style={{ height: "450px" }}>
      <div ref={mapRef} style={{ height: "100%", width: "100%" }} />
    </div>
  );
}