import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, Footprints, Lock, Sparkles, Wand2 } from 'lucide-react';
import { useStore, useTrip } from '../store';
import { aiOptimize, applyProposal, isLocked, localOptimize, scrambleForDemo, type Proposal } from '../lib/optimize';
import { Sheet } from './ui';
import { dayLabel } from '../lib/time';

export function Optimize({ date, onClose }: { date: string; onClose: () => void }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [p, setP] = useState<Proposal | null>(null);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState('');
  const [acc, setAcc] = useState<Set<string>>(new Set());
  const locked = trip.activities.filter((a) => a.date === date && a.start && isLocked(a));

  const run = (local = false) => {
    setBusy(true); setErr(''); setP(null);
    const cur = useStore.getState().trips[useStore.getState().activeId];
    const go = local ? Promise.resolve(localOptimize(cur, date)) : aiOptimize(cur, date);
    go.then((r) => { setP(r); setAcc(new Set(r.changes.map((c) => c.id))); }).catch((e) => setErr((e as Error).message)).finally(() => setBusy(false));
  };
  useEffect(() => run(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const saved = p && p.beforeWalkMin != null && p.afterWalkMin != null ? p.beforeWalkMin - p.afterWalkMin : null;

  return (
    <Sheet open onClose={onClose} wide title={<span className="flex items-center gap-2"><Wand2 size={18} className="text-gold" /> שיפור מסלול · {dayLabel(date).weekday} {dayLabel(date).short}</span>}>
      <div className="space-y-3 pb-3">
        {locked.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-charcoal/60 dark:text-cream/60">
            <Lock size={12} /> נשארים במקום: {locked.map((a) => <span key={a.id} className="rounded-full bg-burgundy/10 px-2 py-0.5 text-burgundy">{a.start} {a.title.length > 22 ? a.title.slice(0, 22) + '…' : a.title}</span>)}
          </div>
        )}
        {busy && <div className="space-y-2"><div className="h-20 animate-pulse rounded-2xl bg-forest/10" /><div className="h-40 animate-pulse rounded-2xl bg-forest/10" /><p className="text-xs text-charcoal/55">בודק שעות פתיחה ומחשב סדר קצר יותר… (עד דקה)</p></div>}
        {err && (
          <div className="rounded-2xl bg-burgundy/10 p-3 text-sm text-burgundy">
            {err}
            <button className="btn-ghost mt-2 w-full text-sm" onClick={() => run(true)}>חישוב מקומי מהיר (בלי בדיקת שעות פתיחה)</button>
          </div>
        )}
        {p && !busy && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="card p-3 text-center"><p className="text-xs text-charcoal/55">הליכה לפני</p><p className="text-2xl font-bold">{p.beforeWalkMin ?? '—'}<span className="text-sm font-normal"> דק׳</span></p></div>
              <div className="card p-3 text-center"><p className="text-xs text-charcoal/55">הליכה אחרי</p><p className={`text-2xl font-bold ${saved && saved > 0 ? 'text-forest dark:text-gold' : ''}`}>{p.afterWalkMin ?? '—'}<span className="text-sm font-normal"> דק׳</span></p></div>
            </div>
            {saved != null && saved > 0 && <p className="flex items-center justify-center gap-1.5 rounded-2xl bg-sage/25 p-2 text-sm font-medium"><Footprints size={16} /> חוסך כ-{saved} דקות הליכה</p>}
            {p.summary && <p className="text-sm leading-relaxed">{p.summary}</p>}
            {p.source === 'demo' && <p className="rounded-xl bg-gold/15 p-2 text-xs">דמו: החישוב כאן מקומי לפי מרחקים. באפליקציה האמיתית Claude גם בודק שעות פתיחה בחיפוש ומסביר כל שינוי.</p>}
            {p.source === 'local' && <p className="rounded-xl bg-gold/15 p-2 text-xs">חישוב מקומי לפי מרחקים בלבד – שעות פתיחה לא נבדקו.</p>}
            {p.warnings.map((w, i) => <p key={i} className="flex items-start gap-1.5 rounded-xl bg-burgundy/10 p-2 text-sm text-burgundy"><AlertTriangle size={15} className="mt-0.5 shrink-0" />{w}</p>)}

            {p.changes.length > 0 ? (
              <div className="card divide-y divide-black/5 dark:divide-white/5">
                {p.changes.map((c) => (
                  <label key={c.id} className="flex items-start gap-3 px-3 py-2.5">
                    <input type="checkbox" className="mt-1 size-5 shrink-0 accent-forest" checked={acc.has(c.id)} onChange={() => setAcc((s) => { const n = new Set(s); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{c.title}</span>
                      <span className="flex items-center gap-1.5 text-sm tabular-nums" dir="ltr" style={{ justifyContent: 'flex-end' }}>
                        <b className="text-forest dark:text-gold">{c.start}–{c.end}</b><ArrowLeft size={13} className="rotate-180 text-charcoal/40" /><s className="text-charcoal/45">{c.oldStart}–{c.oldEnd}</s>
                      </span>
                      {c.reason && <span className="block text-xs text-charcoal/60 dark:text-cream/60">{c.reason}</span>}
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <div className="py-2 text-center text-sm">
                <p>לא נמצא שיפור – הסדר הנוכחי כבר טוב.</p>
                {p.source === 'demo' && <button className="btn-ghost mt-2 w-full text-sm" onClick={() => { let n = 0; update((t) => { n = scrambleForDemo(t, date); }, 'הסדר בולגן לדוגמה – אפשר לבטל'); setTimeout(() => (n ? run() : setErr('אין ביום הזה מספיק אתרים שאפשר להזיז – נסו את שבת או ראשון')), 0); }}>לבלגן את היום לדוגמה ולראות איך זה מתקן</button>}
              </div>
            )}

            {p.hours.length > 0 && (
              <details className="card p-3 text-sm"><summary className="cursor-pointer font-medium">שעות פתיחה שנבדקו ({p.hours.length})</summary>
                <ul className="mt-2 space-y-1">{p.hours.map((h) => <li key={h.id}>{h.title}: {h.hours}{!h.verified && <span className="text-[#8a6a2b]"> (לא אומת)</span>}</li>)}</ul>
              </details>
            )}
            {p.changes.length > 0 && (
              <button className="btn-primary w-full" disabled={!acc.size} onClick={() => { update((t) => applyProposal(t, date, p, acc), `עודכנו ${acc.size} פעילויות – אפשר לבטל`); onClose(); }}>
                <Sparkles size={17} /> החלת {acc.size} שינויים
              </button>
            )}
            <button className="btn-ghost w-full" onClick={() => run()}>חישוב מחדש</button>
          </>
        )}
      </div>
    </Sheet>
  );
}
