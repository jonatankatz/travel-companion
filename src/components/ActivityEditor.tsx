import { useState } from 'react';
import { Copy, Trash2 } from 'lucide-react';
import type { Activity, Category, Priority, Verification } from '../types';
import { newId, useStore, useTrip } from '../store';
import { CAT, Field, Sheet, VERIF } from './ui';
import { dayLabel } from '../lib/time';

export function blankActivity(date: string, order: number): Activity {
  return { id: newId('act'), date, order, title: '', category: 'other', priority: 'normal', verification: 'proposed' };
}

export function ActivityEditor({ act, onClose, isNew }: { act: Activity; onClose: () => void; isNew?: boolean }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [a, setA] = useState<Activity>(act);
  const [more, setMore] = useState(false);
  const set = <K extends keyof Activity>(k: K, v: Activity[K]) => setA((p) => ({ ...p, [k]: v }));
  const num = (v: string) => (v === '' ? undefined : Number(v));

  const save = () => {
    if (!a.title.trim()) return;
    update((t) => {
      const i = t.activities.findIndex((x) => x.id === a.id);
      const moved = i >= 0 && t.activities[i].date !== a.date;
      const clean = { ...a, order: moved ? Math.max(0, ...t.activities.filter((x) => x.date === a.date).map((x) => x.order)) + 1 : a.order };
      if (i >= 0) t.activities[i] = clean; else t.activities.push(clean);
    }, isNew ? 'הפעילות נוספה' : 'נשמר');
    onClose();
  };
  const remove = () => { update((t) => { t.activities = t.activities.filter((x) => x.id !== a.id); }, 'הפעילות נמחקה'); onClose(); };
  const duplicate = () => {
    update((t) => { t.activities.push({ ...a, id: newId('act'), title: a.title + ' (עותק)', order: a.order + 0.5, done: false }); }, 'שוכפל');
    onClose();
  };

  return (
    <Sheet open onClose={onClose} title={isNew ? 'פעילות חדשה' : 'עריכת פעילות'}>
      <form className="space-y-3 pb-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <Field label="שם"><input className="input" autoFocus={isNew} value={a.title} onChange={(e) => set('title', e.target.value)} required /></Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="יום">
            <select className="input" value={a.date} onChange={(e) => set('date', e.target.value)}>
              {trip.days.map((d) => <option key={d.date} value={d.date}>{dayLabel(d.date).short} {dayLabel(d.date).weekday}</option>)}
            </select>
          </Field>
          <Field label="התחלה"><input className="input" type="time" value={a.start ?? ''} onChange={(e) => set('start', e.target.value || undefined)} /></Field>
          <Field label="סיום"><input className="input" type="time" value={a.end ?? ''} onChange={(e) => set('end', e.target.value || undefined)} /></Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="קטגוריה">
            <select className="input" value={a.category} onChange={(e) => set('category', e.target.value as Category)}>
              {Object.entries(CAT).map(([k, v]) => <option key={k} value={k}>{v.he}</option>)}
            </select>
          </Field>
          <Field label="עדיפות">
            <select className="input" value={a.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
              <option value="must">חובה</option><option value="normal">רגיל</option><option value="optional">אופציונלי</option>
            </select>
          </Field>
        </div>
        <Field label="מקום לניווט (שם או כתובת שגוגל מבין)"><input className="input" value={a.place ?? ''} onChange={(e) => set('place', e.target.value || undefined)} placeholder="למשל: Palacio Real de Madrid" /></Field>
        <Field label="תיאור"><textarea className="input min-h-20" value={a.description ?? ''} onChange={(e) => set('description', e.target.value || undefined)} /></Field>
        <Field label="הערות אישיות"><textarea className="input min-h-16" value={a.notes ?? ''} onChange={(e) => set('notes', e.target.value || undefined)} /></Field>
        <Field label="קישור להזמנה">
          <select className="input" value={a.reservationId ?? ''} onChange={(e) => set('reservationId', e.target.value || undefined)}>
            <option value="">ללא</option>
            {trip.reservations.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </Field>
        <label className="flex items-center gap-2 py-1 text-sm"><input type="checkbox" className="size-5 accent-forest" checked={!!a.fixed} onChange={(e) => set('fixed', e.target.checked)} /> קבוע (טיסה / הזמנה מאושרת – לא יוזז אוטומטית)</label>

        <button type="button" className="text-sm font-medium text-forest underline dark:text-gold" onClick={() => setMore(!more)}>{more ? 'פחות שדות' : 'עוד שדות (כתובת, אתר, מחיר, חלופות, מיקום…)'}</button>
        {more && (
          <div className="space-y-3">
            <Field label="כתובת"><input className="input" value={a.address ?? ''} onChange={(e) => set('address', e.target.value || undefined)} /></Field>
            <Field label="אתר"><input className="input" type="url" dir="ltr" value={a.url ?? ''} onChange={(e) => set('url', e.target.value || undefined)} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="מחיר משוער"><input className="input" value={a.price ?? ''} onChange={(e) => set('price', e.target.value || undefined)} /></Field>
              <Field label="שעות פתיחה"><input className="input" value={a.hours ?? ''} onChange={(e) => set('hours', e.target.value || undefined)} /></Field>
            </div>
            <Field label="חלופות"><textarea className="input" value={a.alternatives ?? ''} onChange={(e) => set('alternatives', e.target.value || undefined)} /></Field>
            <div className="grid grid-cols-3 gap-2">
              <Field label="קו רוחב"><input className="input" inputMode="decimal" dir="ltr" value={a.lat ?? ''} onChange={(e) => set('lat', num(e.target.value))} /></Field>
              <Field label="קו אורך"><input className="input" inputMode="decimal" dir="ltr" value={a.lng ?? ''} onChange={(e) => set('lng', num(e.target.value))} /></Field>
              <Field label="אופן הגעה">
                <select className="input" value={a.travelMode ?? 'walking'} onChange={(e) => set('travelMode', e.target.value as Activity['travelMode'])}>
                  <option value="walking">הליכה</option><option value="transit">תח״צ</option><option value="driving">רכב</option>
                </select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label="סטטוס אימות">
                <select className="input" value={a.verification} onChange={(e) => set('verification', e.target.value as Verification)}>
                  {Object.entries(VERIF).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
              </Field>
              <Field label="אזור זמן">
                <select className="input" value={a.tz ?? ''} onChange={(e) => set('tz', e.target.value || undefined)}>
                  <option value="">של הטיול ({trip.timezone})</option><option value="Asia/Jerusalem">ישראל</option>
                </select>
              </Field>
            </div>
          </div>
        )}
        <div className="sticky bottom-0 -mx-5 flex gap-2 bg-cream px-5 pt-3 pb-1 dark:bg-[#121a17]">
          <button className="btn-primary flex-1" type="submit">שמירה</button>
          {!isNew && <button type="button" className="btn-ghost" onClick={duplicate} aria-label="שכפול"><Copy size={18} /></button>}
          {!isNew && <button type="button" className="btn-danger" onClick={remove} aria-label="מחיקה"><Trash2 size={18} /></button>}
        </div>
      </form>
    </Sheet>
  );
}
