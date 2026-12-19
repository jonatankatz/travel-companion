import type { Activity, Trip } from '../types';
import { fromMin, toMin, zonedToEpoch } from './time';
import { haversineKm } from './maps';
import { dayWarnings } from './conflicts';
import { useStore } from '../store';

export interface Change { id: string; title: string; oldStart?: string; oldEnd?: string; start: string; end: string; reason?: string }
export interface Proposal {
  changes: Change[];
  order: string[]; // full new order of the day's ids
  beforeWalkMin: number | null; afterWalkMin: number | null;
  hours: { id: string; title: string; hours: string; verified: boolean }[];
  summary: string; warnings: string[]; source: 'ai' | 'local' | 'demo';
}

const WALK_KMH = 4.8, DETOUR = 1.3;
export const walkMin = (a?: Activity | { lat?: number; lng?: number }, b?: Activity | { lat?: number; lng?: number }) =>
  a?.lat != null && a.lng != null && b?.lat != null && b.lng != null ? Math.round((haversineKm([a.lat, a.lng], [b.lat, b.lng]) * DETOUR / WALK_KMH) * 60) : null;

/** Locked = keeps its time: fixed bookings/flights, items in another time zone, items without a time. */
export const isLocked = (a: Activity) => !!(a.fixed || a.tz || a.category === 'flight' || !a.start);
/** The offline heuristic can't check opening hours or meal times, so it only moves sightseeing items. */
const TIME_SENSITIVE = new Set(['food', 'bakery', 'cocktails', 'market', 'rest', 'hotel', 'transport', 'car', 'flight']);
const localAnchor = (a: Activity) => isLocked(a) || TIME_SENSITIVE.has(a.category) || a.lat == null;
const ep = (t: Trip, a: Activity) => zonedToEpoch(a.date, a.start!, a.tz ?? t.timezone);
const dur = (a: Activity) => (a.start && a.end ? toMin(a.end) - toMin(a.start) : a.durationMin ?? 30);

export function totalWalk(list: Activity[], home?: { lat?: number; lng?: number }): number | null {
  let sum = 0, any = false, prev: Activity | { lat?: number; lng?: number } | undefined = home;
  for (const a of list) {
    if (a.lat == null || ('tz' in a && a.tz)) continue;
    const w = walkMin(prev, a);
    if (w != null && w <= 90) { sum += w; any = true; } // longer legs are drives (airport, Toledo) – not walking
    prev = a;
  }
  return any ? sum : null;
}

/** Local heuristic (no network): nearest-neighbour reorder of free items between locked anchors, then re-time. */
export function localOptimize(trip: Trip, date: string): Proposal {
  const day = trip.activities.filter((a) => a.date === date && a.start && !a.flexible).sort((a, b) => a.order - b.order);
  const out: Activity[] = [];
  const warnings: string[] = [];
  let seg: Activity[] = [];
  let anchor: Activity | { lat?: number; lng?: number } = trip.home;
  const flush = (next?: Activity) => {
    if (!seg.length) return;
    const movable = seg.filter((a) => a.lat != null);
    let ordered = seg;
    if (movable.length > 1) {
      const pool = [...movable], nn: Activity[] = [];
      let cur = anchor;
      while (pool.length) {
        pool.sort((x, y) => (walkMin(cur, x) ?? 999) - (walkMin(cur, y) ?? 999));
        cur = pool.shift()!; nn.push(cur as Activity);
      }
      let k = 0; ordered = seg.map((a) => (a.lat != null ? nn[k++] : a));
    }
    // re-time sequentially from the segment's original start, keeping durations and adding walking time
    const limit = next?.start ? toMin(next.start) : 24 * 60;
    const chain = (withWalk: boolean) => {
      let t = toMin(seg[0].start);
      const r = ordered.map((a, i) => {
        if (i > 0 && withWalk) t += walkMin(ordered[i - 1], a) ?? 0;
        const s = t; t += dur(a);
        return { a, start: fromMin(s), end: fromMin(t) };
      });
      return { r, t };
    };
    // add walking time between stops when it fits; otherwise keep the original (walk-inclusive) durations
    let { r: timed, t } = chain(true);
    if (t > limit) ({ r: timed, t } = chain(false));
    const cost = (l: Activity[]) => totalWalk(next && next.lat != null ? [...l, next] : l, anchor) ?? 0;
    const better = cost(ordered) < cost(seg);
    if (better && t <= limit) { for (const x of timed) out.push({ ...x.a, start: x.start, end: x.end }); }
    else { if (better && t > limit) warnings.push(`לפני "${next?.title}" אין מספיק זמן לסדר אחר – הקטע נשאר כמו שהוא.`); out.push(...seg); }
    anchor = seg[seg.length - 1];
    seg = [];
  };
  for (const a of day) {
    if (localAnchor(a)) { flush(a); out.push(a); if (a.lat != null && !a.tz) anchor = a; } else seg.push(a);
  }
  flush();
  return buildProposal(trip, day, out, [], '', warnings, 'local');
}

function buildProposal(trip: Trip, before: Activity[], after: Activity[], hours: Proposal['hours'], summary: string, warnings: string[], source: Proposal['source'], reasons: Record<string, string> = {}): Proposal {
  const changes: Change[] = [];
  for (const a of after) {
    const o = before.find((x) => x.id === a.id)!;
    const moved = before.indexOf(o) !== after.indexOf(a);
    if (o.start !== a.start || o.end !== a.end || moved) changes.push({ id: a.id, title: a.title, oldStart: o.start, oldEnd: o.end, start: a.start!, end: a.end ?? '', reason: reasons[a.id] });
  }
  const sim = { ...trip, activities: trip.activities.map((x) => after.find((y) => y.id === x.id) ?? x) };
  for (const w of dayWarnings(after, sim)) warnings.push(w.text);
  const b = totalWalk(before, trip.home), af = totalWalk(after, trip.home);
  return { changes, order: after.map((a) => a.id), beforeWalkMin: b, afterWalkMin: af, hours, summary: summary || (changes.length ? '' : 'הסדר הנוכחי כבר יעיל – לא נמצא שיפור.'), warnings, source };
}

/** AI version: checks opening hours with web search and reorders; result is validated locally. */
export async function aiOptimize(trip: Trip, date: string): Promise<Proposal> {
  if (import.meta.env.VITE_DEMO) { await new Promise((r) => setTimeout(r, 1500)); return { ...localOptimize(trip, date), source: 'demo' }; }
  const day = trip.activities.filter((a) => a.date === date && a.start && !a.flexible).sort((a, b) => a.order - b.order);
  if (!navigator.onLine) throw new Error('אין חיבור לאינטרנט');
  const r = await fetch('/api/optimize', {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-trip-passcode': useStore.getState().settings.passcode },
    body: JSON.stringify({
      date, weekday: new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }), home: trip.home.address,
      activities: day.map((a) => ({ id: a.id, start: a.start, end: a.end, title: a.title, place: a.place, address: a.address, lat: a.lat, lng: a.lng, locked: isLocked(a), category: a.category })),
    }),
  });
  const data = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) throw new Error(data.error ?? `HTTP ${r.status}`);
  const items = (data.items ?? []) as { id: string; start: string; end: string; reason?: string }[];
  const hhmm = /^\d{2}:\d{2}$/;
  const warnings: string[] = [...(data.warnings ?? [])];
  const after = day.map((a) => {
    const it = items.find((x) => x.id === a.id);
    if (!it || isLocked(a) || !hhmm.test(it.start) || !hhmm.test(it.end)) return a; // locked items never move
    return { ...a, start: it.start, end: it.end };
  }).sort((x, y) => ep(trip, x) - ep(trip, y));
  const reasons = Object.fromEntries(items.filter((i) => i.reason).map((i) => [i.id, i.reason!]));
  const hours = (data.hours ?? []).filter((h: { id: string }) => day.some((a) => a.id === h.id)).map((h: { id: string; hours: string; verified: boolean }) => ({ ...h, title: day.find((a) => a.id === h.id)!.title }));
  return buildProposal(trip, day, after, hours, data.summary ?? '', warnings, 'ai', reasons);
}

/** Apply only the accepted changes; order follows the new times. */
export function applyProposal(t: Trip, date: string, p: Proposal, accepted: Set<string>) {
  for (const c of p.changes) {
    if (!accepted.has(c.id)) continue;
    const a = t.activities.find((x) => x.id === c.id);
    if (!a || a.fixed) continue;
    a.start = c.start; a.end = c.end || a.end;
  }
  const list = t.activities.filter((a) => a.date === date && !(a.flexible && !a.start));
  const idx = (id: string) => { const i = p.order.indexOf(id); return i < 0 ? 999 : i; };
  list.sort((x, y) => (x.start && y.start ? ep(t, x) - ep(t, y) : 0) || (idx(x.id) - idx(y.id)) || (x.order - y.order));
  list.forEach((a, i) => (a.order = i + 1));
}

/** Demo helper: reverse the time slots of movable sightseeing items so the optimizer has something to fix. */
export function scrambleForDemo(t: Trip, date: string): number {
  const day = t.activities.filter((a) => a.date === date && a.start && !a.flexible).sort((a, b) => a.order - b.order);
  let n = 0, run: Activity[] = [];
  const flip = () => {
    if (run.length >= 2) {
      const slots = run.map((a) => [a.start, a.end] as const);
      run.forEach((a, i) => { [a.start, a.end] = slots[run.length - 1 - i]; });
      const orders = run.map((a) => a.order);
      run.forEach((a, i) => (a.order = orders[run.length - 1 - i]));
      n += run.length;
    }
    run = [];
  };
  for (const a of day) { if (localAnchor(a)) flip(); else run.push(a); }
  flip();
  return n;
}
