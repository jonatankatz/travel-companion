import { useRef, useState } from 'react';
import { Cloud, CloudOff, Download, Plus, RefreshCw, Trash2, Upload, Copy as CopyIcon } from 'lucide-react';
import { useStore, useTrip } from '../store';
import { Field, PageTitle, Section, download } from '../components/ui';
import { blankTrip, madridTrip } from '../seed/madrid';
import type { Trip } from '../types';

/** Merge an imported trip into the existing one without losing documents or personal notes. */
export function mergeImport(local: Trip | undefined, incoming: Trip): Trip {
  if (!local) return incoming;
  const out: Trip = { ...incoming, documents: [...incoming.documents] };
  for (const d of local.documents) if (!out.documents.some((x) => x.id === d.id)) out.documents.push(d);
  out.activities = incoming.activities.map((a) => {
    const l = local.activities.find((x) => x.id === a.id);
    return l ? { ...a, notes: a.notes || l.notes, done: a.done || l.done, favorite: a.favorite || l.favorite } : a;
  });
  out.reservations = incoming.reservations.map((r) => {
    const l = local.reservations.find((x) => x.id === r.id);
    return l ? { ...r, docIds: [...new Set([...r.docIds, ...l.docIds])], ref: r.ref || l.ref, notes: r.notes || l.notes } : r;
  });
  out.days = incoming.days.map((d) => { const l = local.days.find((x) => x.date === d.date); return l ? { ...d, notes: d.notes || l.notes, journal: d.journal || l.journal } : d; });
  out.ai = { ...local.ai, ...incoming.ai };
  out.updatedAt = new Date().toISOString();
  return out;
}

export default function Settings() {
  const trip = useTrip();
  const s = useStore();
  const [pass, setPass] = useState(s.settings.passcode);
  const [nt, setNt] = useState({ name: '', start: '', end: '' });
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const importJson = async (f?: File) => {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text()) as Trip;
      if (!data.id || !Array.isArray(data.activities) || !Array.isArray(data.days)) throw new Error('קובץ לא תקין');
      s.replaceTrip(mergeImport(s.trips[data.id], data));
      setMsg(`הטיול "${data.name}" יובא (מסמכים והערות קיימים נשמרו)`);
    } catch (e) { setMsg('הייבוא נכשל: ' + (e as Error).message); }
  };

  return (
    <div className="fade-up">
      <PageTitle title="הגדרות" />
      <Section title="סנכרון בין הטלפונים (ענן)">
        <div className="card space-y-3 p-4">
          <p className="text-sm text-charcoal/70 dark:text-cream/70">
            {s.settings.cloud ? 'הנתונים נשמרים גם במכשיר וגם במסד הנתונים הפרטי שלכם, ומסתנכרנים בין הטלפונים.' : 'מצב מקומי: הנתונים נשמרים רק בדפדפן של המכשיר הזה, בלי גיבוי ובלי שיתוף.'}
          </p>
          <Field label="קוד גישה לטיול (זהה בשני הטלפונים)"><input className="input" type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} /></Field>
          <div className="flex gap-2">
            {!s.settings.cloud
              ? <button className="btn-primary flex-1" onClick={() => s.setSettings({ passcode: pass, cloud: true })} disabled={!pass}><Cloud size={17} /> הפעלת סנכרון</button>
              : <>
                  <button className="btn-ghost flex-1" onClick={() => { s.setSettings({ passcode: pass }); s.pull(); }}><RefreshCw size={17} /> סנכרון עכשיו</button>
                  <button className="btn-ghost" onClick={() => s.setSettings({ cloud: false })}><CloudOff size={17} /> כיבוי</button>
                </>}
          </div>
          <p className="text-xs">מצב: <b>{{ local: 'מקומי', syncing: 'מסנכרן…', synced: 'מסונכרן ✓', error: 'שגיאה', offline: 'אופליין – יסונכרן כשתחזור רשת' }[s.sync]}</b>{s.syncMsg ? ` – ${s.syncMsg}` : ''}</p>
          <p className="text-xs text-charcoal/50">אותו קוד גישה מפעיל גם את המדריך האישי ואת Madrid Mate.</p>
        </div>
      </Section>

      <Section title="תצוגה">
        <label className="card flex items-center justify-between p-4"><span>מצב כהה</span><input type="checkbox" className="size-6 accent-forest" checked={s.settings.dark} onChange={(e) => s.setSettings({ dark: e.target.checked })} /></label>
      </Section>

      <Section title="הטיולים שלי">
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {Object.values(s.trips).map((t) => (
            <div key={t.id} className="flex items-center gap-2 px-4 py-3">
              <button className="min-w-0 flex-1 text-start" onClick={() => { s.setActive(t.id); location.hash = 'home'; }}>
                <span className="block truncate font-medium">{t.name}{t.id === trip.id ? ' · פעיל' : ''}</span>
                <span className="text-xs text-charcoal/55">{t.startDate} – {t.endDate}</span>
              </button>
              <button className="grid size-9 place-items-center rounded-full bg-forest/5" aria-label="שכפול" onClick={() => s.addTrip({ ...structuredClone(t), id: 'trip-' + Math.random().toString(36).slice(2, 9), name: t.name + ' (עותק)', documents: [], updatedAt: new Date().toISOString() })}><CopyIcon size={15} /></button>
              {Object.keys(s.trips).length > 1 && <button className="grid size-9 place-items-center rounded-full bg-burgundy/10 text-burgundy" aria-label="מחיקה" onClick={() => { if (window.confirm(`למחוק את "${t.name}" מהמכשיר?`)) s.removeTrip(t.id); }}><Trash2 size={15} /></button>}
            </div>
          ))}
        </div>
        <form className="card mt-3 space-y-2 p-4" onSubmit={(e) => { e.preventDefault(); if (!nt.name || !nt.start || !nt.end || nt.end < nt.start) return; s.addTrip(blankTrip(nt.name, nt.start, nt.end)); setNt({ name: '', start: '', end: '' }); location.hash = 'itinerary'; }}>
          <p className="font-medium">טיול חדש</p>
          <input className="input" placeholder="שם הטיול" value={nt.name} onChange={(e) => setNt({ ...nt, name: e.target.value })} />
          <div className="grid grid-cols-2 gap-2"><Field label="מתאריך"><input className="input" type="date" value={nt.start} onChange={(e) => setNt({ ...nt, start: e.target.value })} /></Field><Field label="עד"><input className="input" type="date" value={nt.end} onChange={(e) => setNt({ ...nt, end: e.target.value })} /></Field></div>
          <button className="btn-primary w-full"><Plus size={17} /> יצירה</button>
        </form>
      </Section>

      <Section title="גיבוי, ייצוא וייבוא">
        <div className="card space-y-2 p-4">
          <button className="btn-ghost w-full" onClick={() => download(`${trip.id}-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(trip, null, 2))}><Download size={17} /> ייצוא הטיול כ-JSON</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => importJson(e.target.files?.[0])} />
          <button className="btn-ghost w-full" onClick={() => file.current?.click()}><Upload size={17} /> ייבוא JSON (שומר מסמכים והערות)</button>
          <button className="btn-danger w-full" onClick={() => { if (window.confirm('לאפס את הלו״ז לנתונים המקוריים? מסמכים שהועלו יישארו.')) s.replaceTrip(mergeImport(undefined, { ...madridTrip(), documents: trip.id === 'madrid-2026' ? trip.documents : [] })); }}><RefreshCw size={17} /> איפוס טיול מדריד לנתוני ההתחלה</button>
          {msg && <p className="text-sm">{msg}</p>}
          <p className="text-xs text-charcoal/50">קבצי המסמכים עצמם לא נכללים בקובץ ה-JSON – הם נשמרים במכשיר ובענן.</p>
        </div>
      </Section>

      <Section title="התקנה כאפליקציה">
        <div className="card space-y-2 p-4 text-sm">
          <p><b>iPhone:</b> פתחו ב-Safari ← כפתור השיתוף ← "הוסף למסך הבית".</p>
          <p><b>Android:</b> פתחו ב-Chrome ← תפריט ⋮ ← "התקנת אפליקציה".</p>
          <p className="text-xs text-charcoal/55">אחרי ההתקנה הלו״ז, ההזמנות, הצ׳קליסט, ההסברים שנשמרו והמסמכים שנפתחו פעם אחת זמינים גם בלי אינטרנט. מפות חיות, מזג אוויר ו-AI דורשים חיבור. למפות אופליין – הורידו את אזור מדריד וטולדו באפליקציית Google Maps.</p>
        </div>
      </Section>
    </div>
  );
}
