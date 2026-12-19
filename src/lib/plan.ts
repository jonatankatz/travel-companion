import type { Trip } from '../types';
import { fromMin, toMin } from './time';
import { useStore } from '../store';

export interface Slot {
  open: boolean | null; hours: string; hoursVerified: boolean;
  start: string; end: string; afterActivityId: string;
  reason: string; changes: string; address: string; sources: string[];
}

/** Put an activity into a time slot (after a given activity) and optionally push later non-fixed items. */
export function applySlot(t: Trip, id: string, slot: { start: string; end: string; afterActivityId?: string }, shiftFollowing: boolean) {
  const a = t.activities.find((x) => x.id === id);
  if (!a) return;
  a.start = slot.start; a.end = slot.end; a.flexible = false;
  const day = t.activities.filter((x) => x.date === a.date && x.id !== a.id).sort((x, y) => x.order - y.order);
  const after = day.findIndex((x) => x.id === slot.afterActivityId);
  let idx = after >= 0 ? after + 1 : day.findIndex((x) => x.start && toMin(x.start) > toMin(slot.start));
  if (idx < 0) idx = day.length;
  day.splice(idx, 0, a);
  day.forEach((x, i) => (x.order = i + 1));
  if (!shiftFollowing) return;
  const next = day.slice(idx + 1).find((x) => x.start && !x.tz);
  if (!next?.start) return;
  const overlap = toMin(slot.end) - toMin(next.start);
  if (overlap <= 0) return;
  for (const x of day.slice(idx + 1)) {
    if (x.fixed || !x.start || x.tz) continue;
    x.start = fromMin(toMin(x.start) + overlap);
    if (x.end) x.end = fromMin(toMin(x.end) + overlap);
  }
}

export async function recommendSlot(t: Trip, id: string): Promise<Slot> {
  const a = t.activities.find((x) => x.id === id)!;
  if (import.meta.env.VITE_DEMO) return demoSlot(t, a.date);
  const { settings } = useStore.getState();
  if (!navigator.onLine) throw new Error('אין חיבור לאינטרנט');
  const weekday = new Date(a.date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  const r = await fetch('/api/plan', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-trip-passcode': settings.passcode },
    body: JSON.stringify({
      date: a.date, weekday, home: t.home.address,
      activities: t.activities.filter((x) => x.date === a.date && x.id !== id && !x.flexible).sort((x, y) => x.order - y.order)
        .map((x) => ({ id: x.id, start: x.start, end: x.end, title: x.title, place: x.place, address: x.address, fixed: x.fixed })),
      candidate: { title: a.title, place: a.place, address: a.address, durationMin: a.durationMin ?? 60 },
    }),
  });
  const data = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) throw new Error(data.error ?? `HTTP ${r.status}`);
  return data as Slot;
}

/** Demo build only: a sample answer so the flow can be tried without the server. */
async function demoSlot(t: Trip, date: string): Promise<Slot> {
  await new Promise((r) => setTimeout(r, 1500));
  const day = t.activities.filter((x) => x.date === date && x.start && !x.tz).sort((x, y) => x.order - y.order);
  const prev = day.find((x) => toMin(x.start) >= 14 * 60) ?? day[Math.floor(day.length / 2)];
  const start = prev?.end ?? '15:00';
  return {
    open: true, hours: '10:00–20:00 (דוגמה)', hoursVerified: false, start, end: fromMin(toMin(start) + 60), afterActivityId: prev?.id ?? '',
    reason: `דוגמה בדמו: המקום קרוב ל"${prev?.title ?? ''}", אז הכי חסכוני להיכנס מיד אחריו. באפליקציה האמיתית ההמלצה מגיעה אחרי בדיקת שעות פתיחה בחיפוש ומרחקים אמיתיים.`,
    changes: '', address: '', sources: [],
  };
}
