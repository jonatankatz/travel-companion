import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { Activity, Category } from '../types';
import { newId, useStore, useTrip } from '../store';
import { CAT, Field, Sheet } from './ui';
import { dayLabel, fromMin, toMin } from '../lib/time';
import { Recommend } from './Recommend';

const DUR = [30, 60, 90, 120, 180];

export function QuickAdd({ date, onClose }: { date: string; onClose: () => void }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [title, setTitle] = useState('');
  const [place, setPlace] = useState('');
  const [day, setDay] = useState(date);
  const [cat, setCat] = useState<Category>('landmark');
  const [dur, setDur] = useState(60);
  const [flex, setFlex] = useState(true);
  const [start, setStart] = useState('');
  const [recFor, setRecFor] = useState<string | null>(null);

  const save = (recommend: boolean) => {
    if (!title.trim()) return;
    const id = newId('act');
    const max = Math.max(0, ...trip.activities.filter((a) => a.date === day).map((a) => a.order));
    const a: Activity = {
      id, date: day, order: max + 1, title: title.trim(), place: place.trim() || title.trim(), category: cat,
      priority: 'normal', verification: 'proposed', durationMin: dur,
      ...(flex || !start ? { flexible: true } : { start, end: fromMin(toMin(start) + dur) }),
    };
    update((t) => {
      t.activities.push(a);
      if (!a.flexible) { // keep the list in time order
        const list = t.activities.filter((x) => x.date === day).sort((x, y) => (toMin(x.start) || 9999) - (toMin(y.start) || 9999));
        list.forEach((x, i) => (x.order = i + 1));
      }
    }, 'נוסף ללו״ז');
    if (recommend) setRecFor(id); else onClose();
  };

  if (recFor) return <Recommend id={recFor} onClose={onClose} />;
  return (
    <Sheet open onClose={onClose} title="הוספה ללו״ז">
      <form className="space-y-3 pb-3" onSubmit={(e) => { e.preventDefault(); save(false); }}>
        <Field label="מה?"><input className="input" autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="למשל: Museo del Prado" required /></Field>
        <Field label="כתובת או שם המקום בגוגל (לא חובה)"><input className="input" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Calle de Ruiz de Alarcón 23" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="יום"><select className="input" value={day} onChange={(e) => setDay(e.target.value)}>{trip.days.map((d) => <option key={d.date} value={d.date}>{dayLabel(d.date).weekday} {dayLabel(d.date).short}</option>)}</select></Field>
          <Field label="סוג"><select className="input" value={cat} onChange={(e) => setCat(e.target.value as Category)}>{Object.entries(CAT).map(([k, v]) => <option key={k} value={k}>{v.he}</option>)}</select></Field>
        </div>
        <div>
          <span className="label">כמה זמן?</span>
          <div className="flex gap-1.5">{DUR.map((d) => <button type="button" key={d} onClick={() => setDur(d)} className={`btn min-h-9 flex-1 px-1 text-sm ${dur === d ? 'bg-forest text-cream' : 'bg-forest/5'}`}>{d < 60 ? `${d} ד׳` : `${d / 60} ש׳`}</button>)}</div>
        </div>
        <div className="grid grid-cols-2 rounded-xl bg-forest/5 p-1 text-sm dark:bg-white/5">
          <button type="button" className={`rounded-lg py-2 ${flex ? 'bg-white font-medium shadow dark:bg-white/10' : 'text-charcoal/60'}`} onClick={() => setFlex(true)}>שעה גמישה</button>
          <button type="button" className={`rounded-lg py-2 ${!flex ? 'bg-white font-medium shadow dark:bg-white/10' : 'text-charcoal/60'}`} onClick={() => setFlex(false)}>שעה מסוימת</button>
        </div>
        {!flex && <Field label="שעת התחלה"><input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} /></Field>}
        {flex ? (
          <>
            <button type="button" className="btn w-full bg-gold/30 text-[#5c4520]" onClick={() => save(true)} disabled={!title.trim()}><Sparkles size={17} /> הוספה + המלצה לשעה</button>
            <p className="-mt-1 text-[11px] text-charcoal/55">בודק שעות פתיחה באותו יום, ואז מציע שעה שמתאימה למסלול. אתם מאשרים לפני שזה נכנס.</p>
            <button className="btn-ghost w-full">הוספה בלי שעה (אשבץ אחר כך)</button>
          </>
        ) : <button className="btn-primary w-full" disabled={!start}>הוספה</button>}
      </form>
    </Sheet>
  );
}
