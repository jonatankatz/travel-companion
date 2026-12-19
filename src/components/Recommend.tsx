import { useEffect, useState } from 'react';
import { Clock, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useStore, useTrip } from '../store';
import { applySlot, recommendSlot, type Slot } from '../lib/plan';
import { Sheet } from './ui';
import { dayLabel } from '../lib/time';

export function Recommend({ id, onClose }: { id: string; onClose: () => void }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const a = trip.activities.find((x) => x.id === id);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(true);
  const [shift, setShift] = useState(true);
  const [start, setStart] = useState(''); const [end, setEnd] = useState('');

  const run = () => {
    setBusy(true); setErr('');
    recommendSlot(trip, id).then((s) => { setSlot(s); setStart(s.start); setEnd(s.end); }).catch((e) => setErr((e as Error).message)).finally(() => setBusy(false));
  };
  useEffect(run, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return null;
  const after = trip.activities.find((x) => x.id === slot?.afterActivityId);

  return (
    <Sheet open onClose={onClose} title={<span className="flex items-center gap-2"><Sparkles size={18} className="text-gold" /> שעה מומלצת</span>}>
      <div className="space-y-3 pb-3">
        <p className="font-medium">{a.title} · {dayLabel(a.date).weekday} {dayLabel(a.date).short}</p>
        {busy && <div className="space-y-2"><div className="h-16 animate-pulse rounded-2xl bg-forest/10" /><p className="text-xs text-charcoal/55">בודק שעות פתיחה ומשבץ לפי המסלול… (עד חצי דקה)</p></div>}
        {err && <p className="rounded-2xl bg-burgundy/10 p-3 text-sm text-burgundy">{err}{/הוגדר|קוד/.test(err) ? ' – ראו "עוד ← הגדרות".' : ''}</p>}
        {slot && !busy && (
          <>
            <div className={`rounded-2xl p-3 text-sm ${slot.open === false ? 'bg-burgundy/10 text-burgundy' : 'bg-sage/25'}`}>
              <p className="flex items-center gap-1.5 font-medium">{slot.open === false ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />} שעות פתיחה: {slot.hours || 'לא נמצאו'}</p>
              {!slot.hoursVerified && <p className="mt-1 text-xs">לא אומת ממקור רשמי – כדאי לבדוק לפני שיוצאים.</p>}
            </div>
            {slot.start ? (
              <div className="card p-4">
                <p className="flex items-center gap-2 text-2xl font-bold" dir="ltr" style={{ justifyContent: 'flex-end' }}>{slot.start}–{slot.end} <Clock size={20} className="text-gold" /></p>
                {after && <p className="text-sm text-charcoal/60 dark:text-cream/60">אחרי: {after.title}</p>}
                <p className="mt-2 text-sm leading-relaxed">{slot.reason}</p>
                {slot.changes && <p className="mt-2 rounded-xl bg-gold/15 p-2 text-sm">{slot.changes}</p>}
              </div>
            ) : <p className="text-sm">לא נמצא חלון מתאים ביום הזה. אפשר לנסות יום אחר או לבחור שעה ידנית.</p>}
            <div className="grid grid-cols-2 gap-2">
              <label><span className="label">התחלה</span><input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} /></label>
              <label><span className="label">סיום</span><input className="input" type="time" value={end} onChange={(e) => setEnd(e.target.value)} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-forest" checked={shift} onChange={(e) => setShift(e.target.checked)} /> להזיז את מה שאחרי אם יש חפיפה (בלי לגעת בהזמנות קבועות)</label>
            <button className="btn-primary w-full" disabled={!start || !end} onClick={() => {
              update((t) => {
                applySlot(t, id, { start, end, afterActivityId: slot.afterActivityId }, shift);
                const x = t.activities.find((y) => y.id === id);
                if (x) { if (slot.hours) x.hours = slot.hours; if (slot.address && !x.address) x.address = slot.address; }
              }, `שובץ ל-${start}`);
              onClose();
            }}>שיבוץ בלו״ז</button>
            {slot.sources?.length > 0 && <p className="text-[11px] text-charcoal/50">מקורות: {slot.sources.slice(0, 3).map((u, i) => <a key={i} href={u} target="_blank" rel="noopener" className="underline break-all">{new URL(u).hostname}{i < Math.min(2, slot.sources.length - 1) ? ', ' : ''}</a>)}</p>}
          </>
        )}
        {!busy && <button className="btn-ghost w-full" onClick={run}>בדיקה מחדש</button>}
      </div>
    </Sheet>
  );
}
