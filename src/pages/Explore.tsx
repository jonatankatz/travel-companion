import { useMemo, useState } from 'react';
import { Heart, Navigation, Plus, Sparkles } from 'lucide-react';
import type { Activity, Category, Place } from '../types';
import { newId, useStore, useTrip } from '../store';
import { CAT, CatIcon, Field, PageTitle, Section, Sheet, VERIF } from '../components/ui';
import { TripMap } from '../components/TripMap';
import { ActivityDetail } from '../components/ActivityDetail';
import { HereGuide } from '../components/HereGuide';
import { Guide } from '../components/Guide';
import { dayLabel } from '../lib/time';
import { gDir, gSearch } from '../lib/maps';

export default function Explore() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [day, setDay] = useState<string>('all');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [fav, setFav] = useState(false);
  const [hideDone, setHideDone] = useState(false);
  const [open, setOpen] = useState<Activity | null>(null);
  const [guideFor, setGuideFor] = useState<Place | null>(null);
  const [adding, setAdding] = useState(false);

  const acts = useMemo(() => trip.activities.filter((a) =>
    (day === 'all' || a.date === day) && (cat === 'all' || a.category === cat) && (!fav || a.favorite) && (!hideDone || !a.done) && a.tz !== 'Asia/Jerusalem'),
  [trip.activities, day, cat, fav, hideDone]);
  const places = trip.places.filter((p) => (cat === 'all' || p.category === cat) && (!fav || p.favorite) && day === 'all');
  const cats = [...new Set([...trip.activities.map((a) => a.category), ...trip.places.map((p) => p.category)])];
  const chip = (on: boolean) => `btn shrink-0 min-h-9 px-3 text-sm ${on ? 'bg-forest text-cream' : 'bg-white text-charcoal dark:bg-white/5 dark:text-cream'}`;

  return (
    <div className="fade-up">
      <PageTitle title="מפה וגילוי" sub="כל המקומות בלו״ז ועוד המלצות" />
      <div className="mt-3"><HereGuide /></div>
      <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar">
        <button className={chip(day === 'all')} onClick={() => setDay('all')}>כל הימים</button>
        {trip.days.map((d) => <button key={d.date} className={chip(day === d.date)} onClick={() => setDay(d.date)}>{dayLabel(d.date).weekday}</button>)}
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto no-scrollbar">
        <button className={chip(cat === 'all')} onClick={() => setCat('all')}>הכול</button>
        {cats.map((c) => <button key={c} className={chip(cat === c)} onClick={() => setCat(c)}>{CAT[c].he}</button>)}
        <button className={chip(fav)} onClick={() => setFav(!fav)}><Heart size={14} /> מועדפים</button>
        <button className={chip(hideDone)} onClick={() => setHideDone(!hideDone)}>הסתר שבוצעו</button>
      </div>
      <div className="mt-3"><TripMap activities={acts} places={places} onSelect={setOpen} height="46dvh" showRoute={day !== 'all'} /></div>

      <Section title={`בלו״ז (${acts.length})`}>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {acts.map((a) => (
            <button key={a.id} className="flex w-full items-center gap-3 px-4 py-3 text-start" onClick={() => setOpen(a)}>
              <CatIcon c={a.category} size={15} />
              <span className="min-w-0 flex-1"><span className={`block truncate ${a.done ? 'line-through opacity-50' : ''}`}>{a.title}</span><span className="text-xs text-charcoal/50 dark:text-cream/50">{dayLabel(a.date).weekday} {a.start}</span></span>
              {a.favorite && <Heart size={14} className="fill-burgundy text-burgundy" />}
            </button>
          ))}
        </div>
      </Section>

      <Section title="המלצות נוספות ושווקי כריסמס" action={<button className="btn-ghost min-h-9 px-3 text-sm" onClick={() => setAdding(true)}><Plus size={16} /> מקום</button>}>
        <div className="space-y-2">
          {trip.places.filter((p) => cat === 'all' || p.category === cat).map((p) => (
            <div key={p.id} className="card flex items-center gap-3 p-3">
              <CatIcon c={p.category} size={15} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{p.name}</p>
                <p className="text-xs text-charcoal/55 dark:text-cream/55">{p.description ? p.description + ' · ' : ''}{VERIF[p.verification]}</p>
              </div>
              <button className="grid size-9 place-items-center rounded-full bg-gold/20 text-[#5c4520]" onClick={() => setGuideFor(p)} aria-label="מדריך"><Sparkles size={16} /></button>
              <a className="grid size-9 place-items-center rounded-full bg-forest/5 text-forest dark:text-gold" href={p.lat != null ? gDir(`${p.lat},${p.lng}`) : gSearch(p.name + ' Madrid')} target="_blank" rel="noopener" aria-label="ניווט"><Navigation size={16} /></a>
              <button className="grid size-9 place-items-center rounded-full" onClick={() => update((t) => { const x = t.places.find((y) => y.id === p.id); if (x) x.favorite = !x.favorite; })} aria-label="מועדף"><Heart size={16} className={p.favorite ? 'fill-burgundy text-burgundy' : 'text-charcoal/40'} /></button>
            </div>
          ))}
        </div>
      </Section>

      {open && <ActivityDetail act={open} onClose={() => setOpen(null)} />}
      {guideFor && <Guide place={guideFor.name} lat={guideFor.lat} lng={guideFor.lng} onClose={() => setGuideFor(null)} />}
      {adding && <PlaceEditor onClose={() => setAdding(false)} />}
    </div>
  );
}

function PlaceEditor({ onClose }: { onClose: () => void }) {
  const update = useStore((s) => s.update);
  const trip = useTrip();
  const [p, setP] = useState<Place>({ id: newId('pl'), name: '', category: 'landmark', verification: 'proposed' });
  const [toDay, setToDay] = useState('');
  return (
    <Sheet open onClose={onClose} title="מקום חדש">
      <form className="space-y-3 pb-3" onSubmit={(e) => {
        e.preventDefault(); if (!p.name) return;
        update((t) => {
          t.places.push(p);
          if (toDay) t.activities.push({ id: newId('act'), date: toDay, order: 999, title: p.name, place: p.name, category: p.category, priority: 'optional', verification: 'proposed', description: p.description });
        }, toDay ? 'נוסף ללו״ז' : 'המקום נוסף');
        onClose();
      }}>
        <Field label="שם"><input className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required autoFocus /></Field>
        <Field label="קטגוריה"><select className="input" value={p.category} onChange={(e) => setP({ ...p, category: e.target.value as Category })}>{Object.entries(CAT).map(([k, v]) => <option key={k} value={k}>{v.he}</option>)}</select></Field>
        <Field label="תיאור"><input className="input" value={p.description ?? ''} onChange={(e) => setP({ ...p, description: e.target.value })} /></Field>
        <Field label="להוסיף גם ללו״ז?"><select className="input" value={toDay} onChange={(e) => setToDay(e.target.value)}><option value="">לא</option>{trip.days.map((d) => <option key={d.date} value={d.date}>{dayLabel(d.date).weekday} {dayLabel(d.date).short}</option>)}</select></Field>
        <button className="btn-primary w-full">שמירה</button>
        <button type="button" className="btn-ghost w-full" onClick={onClose}>ביטול</button>
      </form>
    </Sheet>
  );
}
