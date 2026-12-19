import { useState } from 'react';
import { Check, Clock, ExternalLink, Heart, MapPin, Navigation, Pencil, Sparkles, Lock, ArrowLeftRight, FileText } from 'lucide-react';
import type { Activity } from '../types';
import { useStore, useTrip } from '../store';
import { actQuery, gDir, gSearch } from '../lib/maps';
import { Badge, CAT, CatIcon, Sheet, VERIF } from './ui';
import { ActivityEditor } from './ActivityEditor';
import { Guide } from './Guide';
import { Recommend } from './Recommend';
import { fromMin, toMin, dayLabel } from '../lib/time';

const GUIDE_CATS = ['landmark', 'park', 'christmas', 'market', 'neighborhood'];

export function ActivityDetail({ act, onClose }: { act: Activity; onClose: () => void }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const a = trip.activities.find((x) => x.id === act.id) ?? act;
  const [edit, setEdit] = useState(false);
  const [guide, setGuide] = useState(false);
  const [rec, setRec] = useState(false);
  const res = trip.reservations.find((r) => r.id === a.reservationId);
  const q = actQuery(a);
  const patch = (p: Partial<Activity>, msg?: string) => update((t) => { const x = t.activities.find((y) => y.id === a.id); if (x) Object.assign(x, p); }, msg);

  /** Shift this activity and every later non-fixed activity on the same day. */
  const shift = (mins: number) => update((t) => {
    const sm = toMin(a.start);
    for (const x of t.activities) {
      if (x.date !== a.date || x.fixed || !x.start || (x.tz ?? '') !== (a.tz ?? '')) continue;
      if (x.id === a.id || toMin(x.start) > sm) { x.start = fromMin(toMin(x.start) + mins); if (x.end) x.end = fromMin(toMin(x.end) + mins); }
    }
  }, `ההמשך הוזז ב-${mins > 0 ? '+' : ''}${mins} דק׳ (פריטים קבועים לא זזו)`);

  if (edit) return <ActivityEditor act={a} onClose={() => setEdit(false)} />;
  if (rec) return <Recommend id={a.id} onClose={() => setRec(false)} />;
  if (guide) return <Guide place={a.place ?? a.title} lat={a.lat} lng={a.lng} onClose={() => setGuide(false)} />;

  return (
    <Sheet open onClose={onClose} title={<span className="flex items-center gap-3"><CatIcon c={a.category} /> <span className="truncate">{a.title}</span></span>}>
      <div className="space-y-4 pb-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center gap-1 text-charcoal/70 dark:text-cream/70"><Clock size={15} /> {dayLabel(a.date).weekday} {dayLabel(a.date).short} · {a.start ?? '—'}{a.end ? `–${a.end}` : ''}{a.tz === 'Asia/Jerusalem' ? ' (שעון ישראל)' : ''}</span>
          {res && <Badge status={res.status} />}
          {a.fixed && <span className="inline-flex items-center gap-1 rounded-full bg-burgundy/10 px-2 py-0.5 text-[11px] text-burgundy"><Lock size={11} /> קבוע</span>}
          <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] dark:bg-white/10">{VERIF[a.verification]}</span>
          <span className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] dark:bg-white/10">{CAT[a.category].he}</span>
        </div>
        {a.description && <p className="leading-relaxed">{a.description}</p>}
        {a.address && <p className="flex items-start gap-1 text-sm text-charcoal/70 dark:text-cream/70"><MapPin size={15} className="mt-0.5 shrink-0" />{a.address}</p>}
        {a.alternatives && <div className="rounded-2xl bg-gold/15 p-3 text-sm"><b className="flex items-center gap-1"><ArrowLeftRight size={14} /> חלופה:</b> {a.alternatives}</div>}
        {a.notes && <div className="rounded-2xl bg-sage/20 p-3 text-sm whitespace-pre-wrap"><b>הערות:</b> {a.notes}</div>}
        {(a.price || a.hours) && <p className="text-sm">{a.price && <>מחיר: {a.price} · </>}{a.hours && <>שעות: {a.hours}</>}</p>}

        <div className="grid grid-cols-2 gap-2">
          {q && <a className="btn-primary" href={gDir(q, a.travelMode ?? 'walking')} target="_blank" rel="noopener"><Navigation size={18} /> ניווט</a>}
          {q && <a className="btn-ghost" href={gSearch(q)} target="_blank" rel="noopener"><MapPin size={18} /> במפה</a>}
          <button className={a.done ? 'btn bg-sage/40 text-forest' : 'btn-ghost'} onClick={() => patch({ done: !a.done }, a.done ? 'סומן כלא בוצע' : 'כל הכבוד! ✓')}><Check size={18} /> {a.done ? 'בוצע' : 'סמן כבוצע'}</button>
          <button className="btn-ghost" onClick={() => patch({ favorite: !a.favorite })}><Heart size={18} className={a.favorite ? 'fill-burgundy text-burgundy' : ''} /> מועדף</button>
          {GUIDE_CATS.includes(a.category) && <button className="btn col-span-2 bg-gold/20 text-[#5c4520] dark:text-gold" onClick={() => setGuide(true)}><Sparkles size={18} /> המדריך האישי שלי</button>}
          {a.url && <a className="btn-ghost col-span-2" href={a.url} target="_blank" rel="noopener"><ExternalLink size={18} /> אתר</a>}
          {res && res.docIds.length > 0 && <a className="btn-ghost col-span-2" href="#wallet"><FileText size={18} /> מסמכים מצורפים ({res.docIds.length})</a>}
        </div>

        {a.start && (
          <div>
            <p className="label">מאחרים / מקדימים? הזזת הפעילות וכל מה שאחריה היום</p>
            <div className="flex gap-2">
              {[-30, -15, 15, 30, 60].map((m) => <button key={m} className="btn-ghost flex-1 px-1 text-sm" onClick={() => shift(m)} dir="ltr">{m > 0 ? '+' : ''}{m}</button>)}
            </div>
          </div>
        )}
        <div>
          <p className="label">העברה ליום אחר</p>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {trip.days.filter((d) => d.date !== a.date).map((d) => (
              <button key={d.date} className="btn-ghost shrink-0 text-sm" onClick={() => { if (a.fixed && !confirmFixed()) return; patch({ date: d.date, order: 999 }, `הועבר ליום ${dayLabel(d.date).weekday}`); onClose(); }}>{dayLabel(d.date).weekday} {dayLabel(d.date).short}</button>
            ))}
          </div>
        </div>
        {!a.fixed && <button className="btn w-full bg-gold/25 text-[#5c4520] dark:text-gold" onClick={() => setRec(true)}><Sparkles size={18} /> {a.start ? 'למצוא שעה טובה יותר לפי המסלול' : 'שעה מומלצת לפי המסלול ושעות הפתיחה'}</button>}
        <button className="btn-ghost w-full" onClick={() => setEdit(true)}><Pencil size={18} /> עריכה מלאה</button>
      </div>
    </Sheet>
  );
}

function confirmFixed() {
  try { return window.confirm('זו פעילות קבועה (טיסה/הזמנה מאושרת). להעביר בכל זאת?'); } catch { return true; }
}
