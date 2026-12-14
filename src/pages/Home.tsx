import { useMemo, useState } from 'react';
import { AlarmClock, Car, ChevronLeft, Hotel, Navigation, Phone, Plane, Utensils, Map as MapIcon, ListChecks, Wallet as WalletIcon } from 'lucide-react';
import { useTrip } from '../store';
import { dayLabel, fmtDuration, nowParts, zonedToEpoch } from '../lib/time';
import { gDir } from '../lib/maps';
import { useWeather, wxText } from '../lib/weather';
import { useNow } from '../lib/useNow';
import { Badge, CatIcon, Section } from '../components/ui';
import { ActivityDetail } from '../components/ActivityDetail';
import { HereGuide } from '../components/HereGuide';
import type { Activity } from '../types';

export default function Home() {
  const trip = useTrip();
  const now = useNow(30000);
  const wx = useWeather();
  const [open, setOpen] = useState<Activity | null>(null);
  const mad = nowParts(trip.timezone, now);
  const madTime = new Intl.DateTimeFormat('he-IL', { timeZone: trip.timezone, hour: '2-digit', minute: '2-digit' }).format(now);
  const ilTime = new Intl.DateTimeFormat('he-IL', { timeZone: trip.homeTz, hour: '2-digit', minute: '2-digit' }).format(now);

  const timed = useMemo(() => trip.activities.filter((a) => a.start).map((a) => ({ a, t: zonedToEpoch(a.date, a.start!, a.tz ?? trip.timezone) })).sort((x, y) => x.t - y.t), [trip]);
  const first = timed[0]?.t ?? zonedToEpoch(trip.startDate, '00:00', trip.timezone);
  const dayIdx = trip.days.findIndex((d) => d.date === mad.date);
  const next = timed.find((x) => x.t > now && !x.a.done);
  const current = timed.filter((x) => x.t <= now && x.a.date === mad.date && !x.a.done).at(-1);
  const nextRes = timed.find((x) => x.t > now && x.a.reservationId && ['confirmed', 'waitlist'].includes(trip.reservations.find((r) => r.id === x.a.reservationId)?.status ?? ''));
  const todayActs = trip.activities.filter((a) => a.date === (dayIdx >= 0 ? mad.date : trip.startDate)).sort((a, b) => a.order - b.order);
  const deadline = trip.deadline ? zonedToEpoch(trip.deadline.date, trip.deadline.time, trip.deadline.tz ?? trip.timezone) : null;
  const done = trip.checklist.filter((c) => c.done).length;
  const todayWx = wx?.days.find((d) => d.date === mad.date);
  const spent = trip.expenses.reduce((s, e) => s + (e.currency === 'EUR' ? e.amount : trip.ilsRate ? e.amount / trip.ilsRate : 0), 0);
  const todaySpent = trip.expenses.filter((e) => e.date === mad.date).reduce((s, e) => s + (e.currency === 'EUR' ? e.amount : trip.ilsRate ? e.amount / trip.ilsRate : 0), 0);
  const restaurants = trip.reservations.filter((r) => r.kind === 'restaurant' && ['confirmed', 'waitlist'].includes(r.status));
  const car = trip.reservations.find((r) => r.kind === 'car');
  const flights = trip.reservations.filter((r) => r.kind === 'flight');

  return (
    <div className="fade-up">
      <div className="relative -mx-4 -mt-4 overflow-hidden bg-forest px-5 pt-[max(env(safe-area-inset-top),20px)] pb-7 text-cream md:mx-0 md:mt-0 md:rounded-[32px]">
        <svg className="absolute inset-0 size-full opacity-[.13]" aria-hidden><defs><pattern id="st" width="46" height="46" patternUnits="userSpaceOnUse"><path d="M23 8l2.5 6 6.5.5-5 4 1.6 6.3L23 21.4l-5.6 3.4 1.6-6.3-5-4 6.5-.5z" fill="#C4A36B" /></pattern></defs><rect width="100%" height="100%" fill="url(#st)" /></svg>
        <div className="relative">
          <div className="flex items-center justify-between text-xs text-cream/70">
            <span>מדריד {madTime} · ישראל {ilTime}</span>
            {(todayWx || wx?.now != null) && <span>{todayWx ? wxText(todayWx.code).icon : ''} {wx?.now != null ? Math.round(wx.now) + '°' : ''}{todayWx ? ` (${todayWx.min}°–${todayWx.max}°)` : ''}</span>}
          </div>
          <p className="mt-6 font-serif text-lg italic text-gold">{trip.subtitle}</p>
          <h1 className="font-serif text-[34px] leading-[1.05] font-bold" dir="ltr" style={{ textAlign: 'right' }}>{trip.name}</h1>
          <p className="mt-2 text-sm text-cream/80">{trip.destination} · {dayLabel(trip.startDate).short}–{dayLabel(trip.endDate).short}.{trip.endDate.slice(0, 4)}</p>
          <div className="mt-5 rounded-2xl bg-white/10 p-4 backdrop-blur">
            {now < first ? (
              <><p className="text-xs text-cream/70">עד ההמראה</p><p className="text-3xl font-bold tabular-nums">{fmtDuration(first - now)}</p></>
            ) : dayIdx >= 0 ? (
              <><p className="text-xs text-cream/70">יום {dayIdx + 1} מתוך {trip.days.length}</p><p className="text-xl font-semibold">{trip.days[dayIdx].titleHe}</p></>
            ) : <p className="text-lg">הטיול הסתיים – מקווים שנהניתם! ✨</p>}
          </div>
        </div>
      </div>

      {deadline && now < deadline && deadline - now < 36 * 3600000 && (
        <div className="mt-4 flex items-center gap-3 rounded-3xl bg-burgundy p-4 text-cream shadow-lg">
          <AlarmClock className="shrink-0" />
          <div className="min-w-0 flex-1"><p className="text-sm text-cream/80">{trip.deadline!.label}</p><p className="text-xl font-bold">{trip.deadline!.time} · עוד {fmtDuration(deadline - now)}</p></div>
        </div>
      )}

      {(current || next) && (
        <Section title={current ? 'עכשיו' : 'הפעילות הבאה'}>
          <button className="card flex w-full items-center gap-3 p-4 text-start" onClick={() => setOpen((current ?? next)!.a)}>
            <CatIcon c={(current ?? next)!.a.category} size={20} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{(current ?? next)!.a.title}</p>
              <p className="text-sm text-charcoal/60 dark:text-cream/60">{dayLabel((current ?? next)!.a.date).weekday} {(current ?? next)!.a.start}{!current && next ? ` · בעוד ${fmtDuration(next.t - now)}` : ''}</p>
            </div>
            <ChevronLeft className="text-charcoal/30" />
          </button>
          {current && next && <p className="mt-2 px-2 text-sm text-charcoal/60 dark:text-cream/60">אחר כך: {next.a.start} {next.a.title} (בעוד {fmtDuration(next.t - now)})</p>}
          {nextRes && nextRes !== next && <p className="mt-1 px-2 text-sm text-burgundy">ההזמנה הבאה: {nextRes.a.title} – בעוד {fmtDuration(nextRes.t - now)}</p>}
        </Section>
      )}

      <div className="mt-5"><HereGuide /></div>

      <Section title="קיצורי דרך">
        <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
          <Quick href={gDir(trip.home.address, 'walking')} icon={<Hotel />} label="למלון" ext />
          <Quick href="#wallet" icon={<Plane />} label={`טיסות (${flights.length})`} />
          <Quick href="#wallet" icon={<Utensils />} label={`מסעדות (${restaurants.length})`} />
          <Quick href="#wallet" icon={<Car />} label="רכב" sub={car ? undefined : ''} />
          <Quick href="#explore" icon={<MapIcon />} label="מפה" />
          <Quick href="#emergency" icon={<Phone />} label="חירום" danger />
        </div>
      </Section>

      <Section title={dayIdx >= 0 ? 'היום' : `יום ראשון · ${dayLabel(trip.startDate).short}`} action={<a href="#itinerary" className="text-sm text-forest underline dark:text-gold">ללו״ז המלא</a>}>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {todayActs.slice(0, 7).map((a) => {
            const r = trip.reservations.find((x) => x.id === a.reservationId);
            return (
              <button key={a.id} onClick={() => setOpen(a)} className="flex w-full items-center gap-3 px-4 py-2.5 text-start">
                <span className="w-11 shrink-0 text-sm font-semibold tabular-nums">{a.start}</span>
                <span className={`min-w-0 flex-1 truncate ${a.done ? 'line-through opacity-50' : ''}`}>{a.title}</span>
                {r && r.status !== 'walk_in' && <Badge status={r.status} />}
              </button>
            );
          })}
          {todayActs.length > 7 && <a href="#itinerary" className="block px-4 py-2.5 text-center text-sm text-forest dark:text-gold">ועוד {todayActs.length - 7}…</a>}
        </div>
      </Section>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <a href="#checklist" className="card p-4">
          <ListChecks className="text-forest dark:text-gold" />
          <p className="mt-2 text-sm text-charcoal/60 dark:text-cream/60">הכנות לטיול</p>
          <p className="text-xl font-bold">{done}/{trip.checklist.length}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-forest/10"><div className="h-full rounded-full bg-gold" style={{ width: `${(done / Math.max(1, trip.checklist.length)) * 100}%` }} /></div>
        </a>
        <a href="#budget" className="card p-4">
          <WalletIcon className="text-forest dark:text-gold" />
          <p className="mt-2 text-sm text-charcoal/60 dark:text-cream/60">הוצאות {dayIdx >= 0 ? 'היום' : 'עד כה'}</p>
          <p className="text-xl font-bold">€{Math.round(dayIdx >= 0 ? todaySpent : spent)}</p>
          {trip.budgetPerDay && <p className="text-xs text-charcoal/50 dark:text-cream/50">תקציב יומי €{trip.budgetPerDay}</p>}
        </a>
      </div>

      <a href="#emergency" className="mt-4 flex items-center gap-3 rounded-3xl border border-burgundy/20 bg-burgundy/5 p-4 text-burgundy">
        <Phone /> <span className="flex-1 font-medium">מידע חירום · 112</span><ChevronLeft />
      </a>
      <a href={gDir(trip.home.address)} target="_blank" rel="noopener" className="btn-primary mt-3 w-full"><Navigation size={18} /> ניווט חזרה ל-{trip.home.address}</a>

      {open && <ActivityDetail act={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function Quick({ href, icon, label, ext, danger }: { href: string; icon: React.ReactNode; label: string; ext?: boolean; danger?: boolean; sub?: string }) {
  return (
    <a href={href} {...(ext ? { target: '_blank', rel: 'noopener' } : {})} className={`card flex flex-col items-center gap-1.5 px-2 py-3.5 text-center text-sm font-medium ${danger ? 'text-burgundy' : 'text-forest dark:text-gold'}`}>
      {icon}<span className="text-charcoal dark:text-cream">{label}</span>
    </a>
  );
}
