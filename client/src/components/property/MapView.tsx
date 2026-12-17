'use client';

/**
 * რუკა (Leaflet + OpenStreetMap). იტვირთება მხოლოდ ბრაუზერში:
 *   const MapView = dynamic(() => import('@/components/property/MapView'), { ssr: false });
 */
import L from 'leaflet';
import Link from 'next/link';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { useApp } from '@/context/AppContext';
import { formatNumber } from '@/lib/format';
import type { Property } from '@/lib/types';

/** ფასიანი მარკერი (myhome-ის სტილის "ფასის ბუშტი") */
function priceIcon(label: string, highlighted: boolean) {
  return L.divIcon({
    className: '',
    html: `<div style="transform:translate(-50%,-100%);display:inline-block;white-space:nowrap;padding:4px 9px;border-radius:999px;font:700 12px Inter,sans-serif;color:#fff;background:${
      highlighted ? '#e11d48' : '#2563eb'
    };box-shadow:0 4px 12px rgba(15,23,42,.25);border:2px solid #fff">${label}</div>`,
    iconSize: [0, 0],
  });
}

const TBILISI: [number, number] = [41.7151, 44.7871];

export default function MapView({
  items,
  single,
  height = 560,
}: {
  items: Property[];
  /** დეტალურ გვერდზე: ერთი განცხადება, მეტი zoom */
  single?: boolean;
  height?: number;
}) {
  const { currency } = useApp();
  const points = items.filter((p) => p.lat !== null && p.lng !== null);
  const center: [number, number] = points.length ? [points[0].lat!, points[0].lng!] : TBILISI;

  return (
    <div className="overflow-hidden rounded-2xl border border-line" style={{ height }}>
      <MapContainer center={center} zoom={single ? 15 : 12} scrollWheelZoom={!single} style={{ height: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {points.map((p) => {
          const price = currency === 'USD' ? `$${formatNumber(p.priceUsd)}` : `${formatNumber(p.priceGel)} ₾`;
          return (
            <Marker key={p.id} position={[p.lat!, p.lng!]} icon={priceIcon(price, p.vipLevel === 'super_vip')}>
              {!single && (
                <Popup>
                  <Link href={`/properties/${p.id}`} className="block w-48">
                    {p.images[0] && <img src={p.images[0]} alt="" className="mb-2 h-24 w-full rounded-lg object-cover" />}
                    <strong className="block text-sm text-slate-900">{price}</strong>
                    <span className="text-xs text-slate-600">{p.title}</span>
                  </Link>
                </Popup>
              )}
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
