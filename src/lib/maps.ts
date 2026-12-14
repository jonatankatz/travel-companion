import type { Activity } from '../types';
export const gSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
export const gDir = (dest: string, mode: 'walking' | 'driving' | 'transit' = 'walking') =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=${mode}`;
export function actQuery(a: Activity) {
  if (a.place) return a.place;
  if (a.address) return a.address.replace(/\(.*?\)/g, '').trim() + ', Madrid';
  if (a.lat != null && a.lng != null) return `${a.lat},${a.lng}`;
  return '';
}
/** Google Maps multi-stop walking route for a day (max ~9 waypoints). */
export function dayRouteUrl(acts: Activity[], home: string) {
  const stops = acts.map(actQuery).filter(Boolean);
  const uniq = stops.filter((s, i) => s !== stops[i - 1]);
  if (!uniq.length) return gSearch(home);
  const dest = uniq[uniq.length - 1];
  const way = uniq.slice(0, -1).slice(0, 9);
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(home)}&destination=${encodeURIComponent(dest)}${way.length ? '&waypoints=' + encodeURIComponent(way.join('|')) : ''}&travelmode=walking`;
}
export function haversineKm(a: [number, number], b: [number, number]) {
  const R = 6371, toR = (x: number) => (x * Math.PI) / 180;
  const dLat = toR(b[0] - a[0]), dLng = toR(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
