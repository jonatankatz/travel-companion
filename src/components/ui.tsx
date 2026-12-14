import { useEffect, type ReactNode } from 'react';
import {
  Plane, Car, Hotel, Utensils, Croissant, Martini, ShoppingBasket, TreePine, Landmark, Trees, ShoppingBag, MapPinned, BedDouble, MapPin, X, Bus,
} from 'lucide-react';
import type { Category, ResStatus, Verification } from '../types';

export const CAT: Record<Category, { he: string; icon: typeof Plane; color: string }> = {
  flight: { he: 'טיסה', icon: Plane, color: '#762D3A' },
  transport: { he: 'תחבורה', icon: Bus, color: '#5b6b63' },
  hotel: { he: 'לינה', icon: Hotel, color: '#173D34' },
  car: { he: 'רכב', icon: Car, color: '#762D3A' },
  food: { he: 'אוכל', icon: Utensils, color: '#b0743a' },
  bakery: { he: 'מאפייה', icon: Croissant, color: '#b0743a' },
  cocktails: { he: 'קוקטיילים', icon: Martini, color: '#8a4b6a' },
  market: { he: 'שוק', icon: ShoppingBasket, color: '#9a7b3c' },
  christmas: { he: 'כריסמס', icon: TreePine, color: '#2f6b4f' },
  landmark: { he: 'אתר היסטורי', icon: Landmark, color: '#173D34' },
  park: { he: 'פארק ותצפית', icon: Trees, color: '#4f7a5a' },
  shopping: { he: 'שופינג', icon: ShoppingBag, color: '#a0516a' },
  neighborhood: { he: 'שכונה', icon: MapPinned, color: '#5b6b63' },
  rest: { he: 'מנוחה', icon: BedDouble, color: '#7d8a83' },
  other: { he: 'אחר', icon: MapPin, color: '#7d8a83' },
};

export const STATUS: Record<ResStatus, { he: string; cls: string }> = {
  confirmed: { he: 'מאושר', cls: 'bg-forest text-cream' },
  waitlist: { he: 'רשימת המתנה', cls: 'bg-gold/25 text-[#6b5326]' },
  pending: { he: 'ממתין', cls: 'bg-gold/25 text-[#6b5326]' },
  not_booked: { he: 'לא הוזמן', cls: 'bg-burgundy/10 text-burgundy' },
  walk_in: { he: 'בלי הזמנה', cls: 'bg-sage/30 text-forest' },
  cancelled: { he: 'בוטל', cls: 'bg-black/10 text-charcoal/60 line-through' },
  completed: { he: 'הושלם', cls: 'bg-sage/40 text-forest' },
  none: { he: '—', cls: 'bg-black/5' },
};

export const VERIF: Record<Verification, string> = {
  confirmed: 'אושר ע״י המטייל', official: 'אומת רשמית', proposed: 'הצעה', pending: 'ממתין לאימות', outdated: 'לא עדכני', conflict: 'מידע סותר',
};

export function Badge({ status }: { status: ResStatus }) {
  const s = STATUS[status];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${s.cls}`}>{s.he}</span>;
}

export function CatIcon({ c, size = 18 }: { c: Category; size?: number }) {
  const C = CAT[c] ?? CAT.other;
  const I = C.icon;
  return (
    <span className="grid shrink-0 place-items-center rounded-2xl" style={{ background: C.color + '1a', color: C.color, width: size + 18, height: size + 18 }}>
      <I size={size} />
    </span>
  );
}

export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[1000] flex items-end justify-center md:items-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`fade-up relative flex max-h-[92dvh] w-full flex-col rounded-t-[28px] bg-cream md:rounded-[28px] dark:bg-[#121a17] ${wide ? 'md:max-w-3xl' : 'md:max-w-lg'}`}>
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
          <div className="min-w-0 text-lg font-semibold">{title}</div>
          <button className="grid size-10 place-items-center rounded-full bg-black/5 dark:bg-white/10" onClick={onClose} aria-label="סגירה"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom),20px)]">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>;
}

export function Section({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-[15px] font-semibold text-forest dark:text-gold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PageTitle({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 px-1 pt-2">
      <div>
        <h1 className="text-[28px] leading-tight font-bold">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-charcoal/60 dark:text-cream/60">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

/** Tiny markdown renderer (headings, lists, bold, links). Escapes HTML first. */
export function Markdown({ text }: { text: string }) {
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
  const inline = (s: string) =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/(^|\s)(https?:\/\/[^\s<]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
  const html: string[] = [];
  let list = false;
  for (const raw of text.split('\n')) {
    const l = raw.trim();
    const li = /^[-*•]\s+(.*)/.exec(l) || /^\d+[.)]\s+(.*)/.exec(l);
    if (li) { if (!list) { html.push('<ul>'); list = true; } html.push(`<li>${inline(li[1])}</li>`); continue; }
    if (list) { html.push('</ul>'); list = false; }
    if (/^###\s/.test(l)) html.push(`<h3>${inline(l.slice(4))}</h3>`);
    else if (/^##?\s/.test(l)) html.push(`<h2>${inline(l.replace(/^##?\s/, ''))}</h2>`);
    else if (l) html.push(`<p>${inline(l)}</p>`);
  }
  if (list) html.push('</ul>');
  return <div className="prose-he" dangerouslySetInnerHTML={{ __html: html.join('') }} />;
}

export function speak(text: string, lang = 'he-IL', rate = 1) {
  if (!('speechSynthesis' in window)) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[#*_[\]()]/g, ' ').replace(/https?:\S+/g, ''));
  u.lang = lang; u.rate = rate;
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith(lang.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
  return true;
}

export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function download(name: string, data: string | Blob, type = 'application/json') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
