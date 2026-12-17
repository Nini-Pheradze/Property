'use client';

/** რუკა, რომელზეც დაჭერით მონიშნავ ქონების მდებარეობას (იტვირთება მხოლოდ ბრაუზერში) */
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, useMapEvents } from 'react-leaflet';

const pin = L.divIcon({
  className: '',
  html: '<div style="transform:translate(-50%,-100%);width:28px;height:28px;border-radius:50% 50% 50% 0;background:#2563eb;rotate:-45deg;border:3px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,.3)"></div>',
  iconSize: [0, 0],
});

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))),
  });
  return null;
}

export default function LocationPicker({
  lat,
  lng,
  onChange,
}: {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
}) {
  const center: [number, number] = lat !== null && lng !== null ? [lat, lng] : [41.7151, 44.7871];
  return (
    <div className="h-72 overflow-hidden rounded-2xl border border-line">
      <MapContainer center={center} zoom={lat !== null ? 15 : 12} style={{ height: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onChange} />
        {lat !== null && lng !== null && <Marker position={[lat, lng]} icon={pin} />}
      </MapContainer>
    </div>
  );
}
