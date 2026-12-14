import type { Trip } from '../types';
import { dayLabel } from './time';

export function exportItineraryText(t: Trip) {
  const lines = [`${t.name}`, `${t.startDate} – ${t.endDate}`, ''];
  for (const d of t.days) {
    const l = dayLabel(d.date);
    lines.push(`== יום ${l.weekday} ${l.short} – ${d.titleHe} ==`);
    for (const a of t.activities.filter((x) => x.date === d.date).sort((x, y) => x.order - y.order)) {
      const res = t.reservations.find((r) => r.id === a.reservationId);
      lines.push(`${a.start ?? '     '}${a.end ? '–' + a.end : ''}  ${a.title}${res ? ` [${res.status}]` : ''}${a.address ? ` · ${a.address}` : ''}`);
    }
    if (d.notes) lines.push(`הערות: ${d.notes}`);
    lines.push('');
  }
  return lines.join('\n');
}

export function expensesCsv(t: Trip) {
  const rows = [['date', 'title', 'category', 'amount', 'currency', 'payer', 'shared', 'prepaid', 'notes']];
  for (const e of t.expenses) rows.push([e.date, e.title, e.category, String(e.amount), e.currency, e.payer, e.shared ? 'yes' : '', e.prepaid ? 'yes' : '', e.notes ?? '']);
  return '﻿' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}
