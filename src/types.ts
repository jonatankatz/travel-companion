export type Verification = 'confirmed' | 'official' | 'proposed' | 'pending' | 'outdated' | 'conflict';
export type ResStatus = 'confirmed' | 'waitlist' | 'pending' | 'not_booked' | 'walk_in' | 'cancelled' | 'completed' | 'none';
export type Category =
  | 'flight' | 'transport' | 'hotel' | 'car' | 'food' | 'bakery' | 'cocktails' | 'market'
  | 'christmas' | 'landmark' | 'park' | 'shopping' | 'neighborhood' | 'rest' | 'other';
export type Priority = 'must' | 'normal' | 'optional';

export interface Activity {
  id: string;
  date: string; // YYYY-MM-DD (trip local date)
  order: number;
  start?: string; // HH:MM
  end?: string; // HH:MM
  tz?: string; // overrides trip timezone (e.g. Asia/Jerusalem)
  title: string;
  description?: string;
  category: Category;
  place?: string; // name used for map search
  address?: string;
  lat?: number;
  lng?: number;
  url?: string;
  price?: string;
  hours?: string;
  priority: Priority;
  fixed?: boolean; // flights, confirmed reservations – never auto-moved
  done?: boolean;
  favorite?: boolean;
  notes?: string;
  reservationId?: string;
  alternatives?: string;
  verification: Verification;
  travelMode?: 'walking' | 'driving' | 'transit';
  flexible?: boolean; // no fixed time yet – waiting for a recommended slot
  durationMin?: number;
  docIds?: string[];
}

export interface Day {
  date: string;
  title: string;
  titleHe: string;
  theme?: string;
  route?: string;
  routeEstimate?: string;
  notes?: string;
  journal?: string;
  rating?: number;
}

export interface Reservation {
  id: string;
  kind: 'flight' | 'hotel' | 'car' | 'restaurant' | 'ticket' | 'storage' | 'insurance' | 'other';
  title: string;
  status: ResStatus;
  date?: string;
  time?: string;
  tz?: string;
  address?: string;
  url?: string;
  ref?: string;
  details: { label: string; value: string }[];
  notes?: string;
  docIds: string[];
  verification: Verification;
}

export interface DocMeta {
  id: string;
  title: string;
  category: Reservation['kind'] | 'outbound' | 'return';
  fileName: string;
  mime: string;
  size: number;
  ref?: string;
  date?: string;
  notes?: string;
  reservationId?: string;
  createdAt: string;
}

export interface ChecklistItem { id: string; text: string; done: boolean; category?: string; due?: string; }
export interface Expense {
  id: string; date: string; title: string; amount: number; currency: 'EUR' | 'ILS';
  category: string; payer: string; shared?: boolean; prepaid?: boolean; notes?: string;
}
export interface ShoppingItem {
  id: string; brand?: string; name: string; store?: string; address?: string; url?: string;
  expected?: string; actual?: string; priority: Priority; bought: boolean; notes?: string;
}
export interface Place {
  id: string; name: string; category: Category; area?: string; description?: string;
  address?: string; lat?: number; lng?: number; url?: string; verification: Verification; favorite?: boolean;
}
export interface Phrase { es: string; he: string; }
export interface Contact { label: string; value: string; }
export interface AiCache { [key: string]: { text: string; at: string } }

export interface Trip {
  id: string;
  name: string;
  subtitle: string;
  destination: string;
  startDate: string;
  endDate: string;
  timezone: string;
  homeTz: string;
  travelers: string[];
  home: { name: string; address: string; lat?: number; lng?: number };
  days: Day[];
  activities: Activity[];
  reservations: Reservation[];
  documents: DocMeta[];
  checklist: ChecklistItem[];
  expenses: Expense[];
  shopping: ShoppingItem[];
  places: Place[];
  phrases: Phrase[];
  tips: string[];
  dietary: string[];
  emergency: Contact[];
  budgetPerDay?: number;
  ilsRate?: number; // ILS per 1 EUR, manually entered
  ilsRateDate?: string;
  ai: AiCache;
  deadline?: { label: string; date: string; time: string; tz?: string };
  updatedAt: string;
}
