import { describe, expect, it } from 'vitest';
import { zonedToEpoch, nowParts, fromMin, toMin } from '../lib/time';
import { madridTrip } from '../seed/madrid';
import { dayWarnings, deadlineWarnings } from '../lib/conflicts';
import { mergeImport } from '../pages/Settings';
import { dayRouteUrl, gDir } from '../lib/maps';

describe('time zones', () => {
  it('converts Madrid wall time to UTC (CET = UTC+1 in December)', () => {
    expect(new Date(zonedToEpoch('2026-12-22', '21:45', 'Europe/Madrid')).toISOString()).toBe('2026-12-22T20:45:00.000Z');
  });
  it('converts Israel wall time to UTC (IST = UTC+2)', () => {
    expect(new Date(zonedToEpoch('2026-12-18', '05:30', 'Asia/Jerusalem')).toISOString()).toBe('2026-12-18T03:30:00.000Z');
  });
  it('TLV departure 05:30 is before MAD landing 10:00', () => {
    expect(zonedToEpoch('2026-12-18', '05:30', 'Asia/Jerusalem')).toBeLessThan(zonedToEpoch('2026-12-18', '10:00', 'Europe/Madrid'));
  });
  it('nowParts reads Madrid time independent of device', () => {
    expect(nowParts('Europe/Madrid', Date.UTC(2026, 11, 19, 23, 30))).toEqual({ date: '2026-12-20', time: '00:30' });
  });
  it('min helpers', () => { expect(fromMin(toMin('23:50') + 20)).toBe('00:10'); });
});

describe('seed data', () => {
  const t = madridTrip();
  it('has 5 populated days', () => {
    expect(t.days).toHaveLength(5);
    for (const d of t.days) expect(t.activities.filter((a) => a.date === d.date).length).toBeGreaterThan(5);
  });
  it('keeps fixed facts', () => {
    expect(t.reservations.find((r) => r.id === 'res-rural')?.status).toBe('confirmed');
    expect(t.reservations.find((r) => r.id === 'res-lana')?.status).toBe('waitlist');
    expect(t.activities.some((a) => a.title.includes('IB1873') && a.start === '21:45' && a.fixed)).toBe(true);
    expect(t.deadline?.time).toBe('18:20');
  });
  it('does not invent flight numbers for the outbound flight', () => {
    const out = t.reservations.find((r) => r.id === 'res-outbound')!;
    expect(out.ref ?? '').toBe('');
  });
  it('every reservation link points to an existing reservation', () => {
    for (const a of t.activities) if (a.reservationId) expect(t.reservations.some((r) => r.id === a.reservationId)).toBe(true);
  });
  it('seed itinerary has no conflicts', () => {
    for (const d of t.days) expect(dayWarnings(t.activities.filter((a) => a.date === d.date), t)).toEqual([]);
  });
});

describe('conflicts', () => {
  it('detects overlap and airport deadline', () => {
    const t = madridTrip();
    const day = t.activities.filter((a) => a.date === '2026-12-22');
    const lunch = day.find((a) => a.title.includes('צהריים'))!;
    lunch.end = '18:40';
    expect(dayWarnings(day, t).length).toBeGreaterThan(0);
    expect(deadlineWarnings(day, t).some((w) => w.id === lunch.id)).toBe(true);
  });
});

describe('import merge', () => {
  it('keeps documents and notes when importing an updated itinerary', () => {
    const local = madridTrip();
    local.documents.push({ id: 'doc-1', title: 'x', category: 'hotel', fileName: 'x.pdf', mime: 'application/pdf', size: 1, createdAt: '' });
    local.activities[5].notes = 'my note';
    local.reservations[0].docIds.push('doc-1');
    const incoming = madridTrip();
    const m = mergeImport(local, incoming);
    expect(m.documents.map((d) => d.id)).toContain('doc-1');
    expect(m.activities[5].notes).toBe('my note');
    expect(m.reservations[0].docIds).toContain('doc-1');
  });
});

describe('maps', () => {
  it('builds Google Maps URLs', () => {
    expect(gDir('Gran Vía 54, Madrid')).toBe('https://www.google.com/maps/dir/?api=1&destination=Gran%20V%C3%ADa%2054%2C%20Madrid&travelmode=walking');
    const t = madridTrip();
    expect(dayRouteUrl(t.activities.filter((a) => a.date === '2026-12-19'), t.home.address)).toContain('waypoints=');
  });
});

import { applySlot } from '../lib/plan';
describe('flexible slot', () => {
  it('places a flexible activity after the chosen one and pushes later non-fixed items', () => {
    const t = madridTrip();
    const day = '2026-12-19';
    t.activities.push({ id: 'new', date: day, order: 99, title: 'Prado', category: 'landmark', priority: 'normal', verification: 'proposed', flexible: true, durationMin: 60 });
    const retiro = t.activities.find((a) => a.date === day && a.title.includes('Retiro'))!; // 11:15–12:45
    const akiro = t.activities.find((a) => a.date === day && a.title.includes('Akiro'))!; // 13:00
    const rural = t.activities.find((a) => a.date === day && a.title.includes('RURAL'))!; // fixed 20:30
    applySlot(t, 'new', { start: '12:45', end: '13:45', afterActivityId: retiro.id }, true);
    const n = t.activities.find((a) => a.id === 'new')!;
    expect(n.flexible).toBe(false);
    expect(n.order).toBe(retiro.order + 1);
    expect(akiro.start).toBe('13:45');
    expect(rural.start).toBe('20:30');
  });
});

import { localOptimize, applyProposal, scrambleForDemo } from '../lib/optimize';
describe('route optimizer (local)', () => {
  it('never moves locked items and does not lengthen walking', () => {
    const t = madridTrip();
    for (const d of t.days) {
      const p = localOptimize(t, d.date);
      for (const c of p.changes) expect(t.activities.find((a) => a.id === c.id)!.fixed).toBeFalsy();
      if (p.beforeWalkMin != null && p.afterWalkMin != null) expect(p.afterWalkMin).toBeLessThanOrEqual(p.beforeWalkMin);
    }
  });
  it('fixes a scrambled day and keeps times in order', () => {
    const t = madridTrip();
    const day = '2026-12-20';
    expect(scrambleForDemo(t, day)).toBeGreaterThanOrEqual(2);
    const p = localOptimize(t, day);
    expect(p.changes.length).toBeGreaterThan(0);
    expect(p.afterWalkMin!).toBeLessThan(p.beforeWalkMin!);
    applyProposal(t, day, p, new Set(p.changes.map((c) => c.id)));
    const after = t.activities.filter((a) => a.date === day && !a.tz).sort((a, b) => a.order - b.order);
    for (let i = 1; i < after.length; i++) expect(after[i].start! >= after[i - 1].start!).toBe(true);
    expect(after.find((a) => a.title.includes('Casa Lucio'))!.start).toBe('13:00');
  });
});
