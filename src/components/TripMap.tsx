import { useEffect, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed, Maximize2, Minimize2 } from 'lucide-react';
import type { Activity, Place } from '../types';
import { useTrip } from '../store';
import { CAT } from './ui';
import { renderToStaticMarkup } from 'react-dom/server';

// CARTO basemap key is browser-visible by design (tiles load in the browser). Set VITE_CARTO_KEY in Vercel.
// Build-time key first; otherwise read it at runtime from /api/config (works without a rebuild).
const BUILD_KEY = (import.meta.env.VITE_CARTO_KEY as string | undefined) || '';
const tileUrl = (key: string) => key
  ? `https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(key)}`
  : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
let keyPromise: Promise<string> | null = null;
function loadKey(): Promise<string> {
  if (BUILD_KEY) return Promise.resolve(BUILD_KEY);
  const cached = () => { try { return localStorage.getItem('carto-key') ?? ''; } catch { return ''; } };
  keyPromise ??= fetch('/api/config', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : Promise.reject())).then((j: { cartoKey?: string }) => {
    const k = j.cartoKey ?? '';
    try { localStorage.setItem('carto-key', k); } catch { /* ignore */ }
    return k;
  }).catch(cached); // offline: use the last key we saw
  return keyPromise;
}
function useCartoKey() {
  const [key, setKey] = useState<string | null>(BUILD_KEY || null);
  useEffect(() => { if (!BUILD_KEY) loadKey().then(setKey); }, []);
  return key;
}

const iconCache = new Map<string, L.DivIcon>();
function pin(color: string, Icon: typeof CAT.other.icon, key: string, done?: boolean) {
  const k = key + (done ? 'd' : '');
  if (!iconCache.has(k)) {
    const svg = renderToStaticMarkup(<Icon size={15} color="#fff" />);
    iconCache.set(k, L.divIcon({
      className: '', iconSize: [32, 32], iconAnchor: [16, 30], popupAnchor: [0, -28],
      html: `<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${done ? '#A8B9AB' : color};display:grid;place-items:center;box-shadow:0 2px 6px rgba(0,0,0,.3);border:2px solid #fff"><div style="transform:rotate(45deg);display:grid">${svg}</div></div>`,
    }));
  }
  return iconCache.get(k)!;
}
const homeIcon = L.divIcon({ className: '', iconSize: [36, 36], iconAnchor: [18, 18], html: '<div style="width:36px;height:36px;border-radius:12px;background:#C4A36B;border:3px solid #fff;display:grid;place-items:center;color:#173D34;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.3)">⌂</div>' });

function Fit({ pts }: { pts: [number, number][] }) {
  const map = useMap();
  useEffect(() => { if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.15), { maxZoom: 16 }); }, [JSON.stringify(pts)]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
function Resize({ dep }: { dep: unknown }) { const map = useMap(); useEffect(() => { setTimeout(() => map.invalidateSize(), 50); }, [dep, map]); return null; }

export function TripMap({ activities, places = [], height = '50dvh', onSelect, showRoute }: {
  activities: Activity[]; places?: Place[]; height?: string; onSelect?: (a: Activity) => void; showRoute?: boolean;
}) {
  const trip = useTrip();
  const [full, setFull] = useState(false);
  const cartoKey = useCartoKey();
  const [me, setMe] = useState<[number, number] | null>(null);
  const [locErr, setLocErr] = useState('');
  const pts = useMemo(() => activities.filter((a) => a.lat != null && a.lng != null && a.tz !== 'Asia/Jerusalem'), [activities]);
  const fitPts = pts.map((a) => [a.lat!, a.lng!] as [number, number]).concat(places.filter((p) => p.lat != null).map((p) => [p.lat!, p.lng!] as [number, number]));
  const locate = () => {
    setLocErr('');
    navigator.geolocation?.getCurrentPosition((p) => setMe([p.coords.latitude, p.coords.longitude]), () => setLocErr('אין הרשאת מיקום'), { enableHighAccuracy: true, timeout: 10000 });
  };
  const missing = activities.filter((a) => a.lat == null && a.tz !== 'Asia/Jerusalem' && a.place).length;

  return (
    <div className={full ? 'fixed inset-0 z-[900] bg-cream p-2 pt-[max(env(safe-area-inset-top),8px)] dark:bg-[#0f1714]' : 'relative'}>
      <div className="relative" style={{ height: full ? '100%' : height }}>
        <MapContainer center={[40.4168, -3.7038]} zoom={14} className="size-full" zoomControl={false}>
          {cartoKey !== null && <TileLayer key={cartoKey} attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>' url={tileUrl(cartoKey)} />}
          <Fit pts={fitPts.length ? fitPts : [[40.4168, -3.7038]]} />
          <Resize dep={full} />
          {trip.home.lat != null && <Marker position={[trip.home.lat, trip.home.lng!]} icon={homeIcon}><Popup>{trip.home.name}<br />{trip.home.address}</Popup></Marker>}
          {showRoute && pts.length > 1 && <Polyline positions={pts.map((a) => [a.lat!, a.lng!] as [number, number])} pathOptions={{ color: '#762D3A', weight: 3, dashArray: '6 8', opacity: 0.7 }} />}
          {pts.map((a) => {
            const c = CAT[a.category] ?? CAT.other;
            return <Marker key={a.id} position={[a.lat!, a.lng!]} icon={pin(c.color, c.icon, a.category, a.done)} eventHandlers={{ click: () => onSelect?.(a) }} />;
          })}
          {places.filter((p) => p.lat != null).map((p) => {
            const c = CAT[p.category] ?? CAT.other;
            return <Marker key={p.id} position={[p.lat!, p.lng!]} icon={pin(c.color, c.icon, p.category)}><Popup><b>{p.name}</b>{p.description && <><br />{p.description}</>}</Popup></Marker>;
          })}
          {me && <CircleMarker center={me} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: '#2b7bff', fillOpacity: 1 }} />}
        </MapContainer>
        <div className="absolute top-3 end-3 z-[500] flex flex-col gap-2">
          <button className="grid size-11 place-items-center rounded-full bg-white text-forest shadow-lg" onClick={() => setFull(!full)} aria-label="מסך מלא">{full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button>
          <button className="grid size-11 place-items-center rounded-full bg-white text-forest shadow-lg" onClick={locate} aria-label="המיקום שלי"><LocateFixed size={18} /></button>
        </div>
      </div>
      <p className="mt-1.5 px-1 text-[11px] text-charcoal/50 dark:text-cream/50">
        {showRoute && 'הקו המקווקו מחבר בין התחנות בקו ישר – לזמני הליכה אמיתיים השתמשו בכפתור הניווט. '}
        {missing > 0 && `${missing} מקומות ללא מיקום מאומת לא מוצגים במפה. `}
        {locErr}
      </p>
    </div>
  );
}
