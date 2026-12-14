import type { Activity, Trip } from '../types';
import { toMin, zonedToEpoch } from './time';

export interface Warning { id: string; level: 'warn' | 'danger'; text: string }

/** Detect overlaps and ordering problems inside one day. Only compares activities in the same time zone. */
export function dayWarnings(acts: Activity[], trip: Trip): Warning[] {
  const out: Warning[] = [];
  const timed = acts.filter((a) => a.start);
  for (let i = 1; i < timed.length; i++) {
    const p = timed[i - 1], c = timed[i];
    const ptz = p.tz ?? trip.timezone, ctz = c.tz ?? trip.timezone;
    const pEnd = zonedToEpoch(p.date, p.end ?? p.start!, ptz);
    const pStart = zonedToEpoch(p.date, p.start!, ptz);
    const cStart = zonedToEpoch(c.date, c.start!, ctz);
    if (cStart < pStart) out.push({ id: c.id, level: 'warn', text: `"${c.title}" מתחיל לפני הפעילות שמעליו – אולי צריך לסדר לפי שעה` });
    else if (cStart < pEnd) {
      const lvl = c.fixed || p.fixed ? 'danger' : 'warn';
      out.push({ id: c.id, level: lvl, text: `חפיפה: "${p.title}" נגמר ב-${p.end} ו-"${c.title}" מתחיל ב-${c.start}` });
    }
  }
  return out;
}

/** Airport buffer check against the trip deadline (e.g. latest terminal arrival). */
export function deadlineWarnings(acts: Activity[], trip: Trip): Warning[] {
  if (!trip.deadline) return [];
  const dl = trip.deadline;
  const dlMin = toMin(dl.time);
  return acts
    .filter((a) => a.date === dl.date && !a.fixed && a.end && a.category !== 'flight' && toMin(a.end) > dlMin && toMin(a.start) < dlMin)
    .map((a) => ({ id: a.id, level: 'danger' as const, text: `"${a.title}" נגמר אחרי המועד האחרון להגעה לשדה (${dl.time})` }));
}
