import type { Activity, Category, Trip, Priority, Verification } from '../types';

let n = 0;
const id = (p: string) => `${p}-${++n}`;
const D1 = '2026-12-18', D2 = '2026-12-19', D3 = '2026-12-20', D4 = '2026-12-21', D5 = '2026-12-22';

type Opt = Partial<Activity>;
const orders: Record<string, number> = {};
function a(date: string, start: string | undefined, end: string | undefined, title: string, category: Category, o: Opt = {}): Activity {
  orders[date] = (orders[date] ?? 0) + 1;
  return {
    id: id('act'), date, order: orders[date], start, end, title, category,
    priority: (o.priority ?? 'normal') as Priority,
    verification: (o.verification ?? 'proposed') as Verification,
    ...o,
  };
}

const HOME = 'Gran Vía 54, Madrid';

export function madridTrip(): Trip {
  n = 0; for (const k of Object.keys(orders)) delete orders[k];
  const R = {
    out: 'res-outbound', ret: 'res-return', hotel: 'res-hotel', car: 'res-car', rural: 'res-rural', lana: 'res-lana',
    palace: 'res-palace', lucio: 'res-lucio', akiro: 'res-akiro', once: 'res-oncemil', gines: 'res-gines', storage: 'res-storage',
  };
  const activities: Activity[] = [
    // DAY 1
    a(D1, '03:00', '05:30', 'הגעה לנתב״ג עם דני', 'transport', { tz: 'Asia/Jerusalem', place: 'Ben Gurion Airport', lat: 32.0055, lng: 34.8854, fixed: true, verification: 'confirmed', description: 'מונית עם דני. צ׳ק-אין אונליין לפני ההגעה. ללא מזוודה רשומה.', reservationId: R.out }),
    a(D1, '05:30', undefined, 'טיסה TLV → MAD', 'flight', { tz: 'Asia/Jerusalem', fixed: true, verification: 'confirmed', reservationId: R.out, description: 'חברת תעופה ומספר טיסה: לא הוזנו עדיין.' }),
    a(D1, '10:00', '11:15', 'נחיתה ב-Madrid-Barajas והליכי שדה', 'flight', { place: 'Madrid-Barajas Airport', lat: 40.4839, lng: -3.568, fixed: true, verification: 'confirmed', reservationId: R.out }),
    a(D1, '11:15', '12:00', 'נסיעה למרכז מדריד', 'transport', { place: HOME, travelMode: 'transit' }),
    a(D1, '12:00', '12:15', 'אחסון מזוודות ליד Gran Vía 54', 'hotel', { reservationId: R.storage, description: 'עדיף לשאול את מקום הלינה אם אפשר להשאיר מזוודות לפני הצ׳ק-אין. חלופה: Lock & Be Free, Calle de la Flor Alta 2.', verification: 'pending' }),
    a(D1, '12:15', '13:00', 'Chocolatería San Ginés', 'food', { place: 'Chocolatería San Ginés, Madrid', address: 'Pasadizo de San Ginés 5', lat: 40.4168, lng: -3.7067, description: 'צ׳ורוס עם שוקו ספרדי סמיך.', reservationId: R.gines, priority: 'must' }),
    a(D1, '13:00', '13:30', 'Puerta del Sol', 'landmark', { place: 'Puerta del Sol, Madrid', lat: 40.4169, lng: -3.7035, description: 'קילומטר אפס, פסל הדוב ועץ התות, קישוטי חג.' }),
    a(D1, '13:30', '14:15', 'Plaza Mayor ושוק הכריסמס', 'christmas', { place: 'Plaza Mayor, Madrid', lat: 40.4155, lng: -3.7074, url: 'https://mercadonavidadplazamayor.com/', priority: 'must' }),
    a(D1, '14:15', '15:15', 'Mercado de San Miguel', 'market', { place: 'Mercado de San Miguel, Madrid', lat: 40.4154, lng: -3.709, description: 'שוק אוכל וטעימות טאפאס.' }),
    a(D1, '15:15', '16:00', 'הליכה דרך Callao ו-Gran Vía למלון', 'neighborhood', { place: HOME }),
    a(D1, '16:00', '18:30', 'צ׳ק-אין ומנוחה', 'hotel', { place: HOME, reservationId: R.hotel, fixed: true, verification: 'confirmed' }),
    a(D1, '18:30', '19:45', 'שופינג ב-Gran Vía', 'shopping', { place: 'Gran Vía, Madrid' }),
    a(D1, '19:45', '21:00', 'La Navideña – Plaza de España', 'christmas', { place: 'Plaza de España, Madrid', lat: 40.4233, lng: -3.7122, url: 'https://www.lanavidena.com/', description: 'לבדוק אם מופע הערב פועל בתאריך.' }),
    a(D1, '21:00', undefined, 'ארוחת ערב קלילה וחזרה למלון', 'food', { priority: 'optional' }),
    // DAY 2
    a(D2, '09:30', '10:15', 'ארוחת בוקר', 'food'),
    a(D2, '10:15', '10:45', 'הליכה ב-Gran Vía לכיוון Cibeles', 'neighborhood'),
    a(D2, '10:45', '11:15', 'Plaza de Cibeles ו-Puerta de Alcalá', 'landmark', { place: 'Puerta de Alcalá, Madrid', lat: 40.42, lng: -3.6887 }),
    a(D2, '11:15', '12:45', 'Parque del Buen Retiro', 'park', { place: 'Estanque Grande del Retiro, Madrid', lat: 40.418, lng: -3.6833, description: 'האגם הגדול, אנדרטת אלפונסו ה-12, הגנים. סירות משוטים – אם פתוח ומזג האוויר מאפשר.', priority: 'must', alternatives: 'בגשם: Galería Canalejas או Azotea del Círculo de Bellas Artes.' }),
    a(D2, '13:00', '14:00', 'Akiro Hand Roll Bar', 'food', { place: 'Akiro Hand Roll Bar, Madrid', address: 'Calle Hermosilla 40 (לאימות)', reservationId: R.akiro, verification: 'pending', description: 'ללא הזמנה. לאמת שעות וכתובת.' }),
    a(D2, '14:00', '14:45', 'Mercado de la Paz – Casa Dani', 'market', { place: 'Mercado de la Paz, Madrid', address: 'Calle de Ayala 28', lat: 40.4279, lng: -3.6836, description: 'טורטייה ספרדית מסורתית.' }),
    a(D2, '14:45', '17:00', 'שופינג בסלמנקה', 'shopping', { place: 'Calle Serrano, Madrid', description: 'Serrano, Hermosilla, Jorge Juan, Goya, Velázquez.' }),
    a(D2, '17:00', '18:00', 'שוק אומנים – Paseo de Recoletos', 'christmas', { place: 'Paseo de Recoletos, Madrid', lat: 40.4225, lng: -3.6925 }),
    a(D2, '18:00', '19:45', 'חזרה למלון ומנוחה', 'rest', { place: HOME }),
    a(D2, '20:30', '22:30', 'ארוחת ערב ב-RURAL', 'food', { place: 'RURAL restaurante, Calle Marqués de Cubas 8, Madrid', address: 'Calle Marqués de Cubas 8', lat: 40.4178, lng: -3.6958, url: 'https://www.restauranterural.com/', fixed: true, verification: 'confirmed', reservationId: R.rural, priority: 'must' }),
    a(D2, '22:30', undefined, 'הליכת אורות חג (אופציונלי)', 'christmas', { priority: 'optional' }),
    // DAY 3
    a(D3, '09:00', '09:30', 'קפה ויציאה', 'food'),
    a(D3, '09:30', '11:30', 'שוק הפשפשים El Rastro', 'market', { place: 'Plaza de Cascorro, Madrid', lat: 40.4097, lng: -3.7071, description: 'להתחיל ב-Plaza de Cascorro, להמשיך ל-Ribera de Curtidores וחנויות העתיקות. מומלץ להגיע מוקדם.', priority: 'must' }),
    a(D3, '11:30', '12:45', 'שכונת La Latina ו-Cava Baja', 'neighborhood', { place: 'Calle Cava Baja, Madrid', lat: 40.4122, lng: -3.7097 }),
    a(D3, '13:00', '13:45', 'Casa Lucio', 'food', { place: 'Casa Lucio, Madrid', address: 'Calle Cava Baja 35', url: 'https://casalucio.es/', reservationId: R.lucio, description: 'Huevos Rotos / Huevos Estrellados.' }),
    a(D3, '13:45', '14:15', 'Catedral de la Almudena', 'landmark', { place: 'Catedral de la Almudena, Madrid', lat: 40.4157, lng: -3.7144 }),
    a(D3, '14:15', '15:30', 'Palacio Real de Madrid', 'landmark', { place: 'Palacio Real de Madrid', lat: 40.418, lng: -3.7143, url: 'https://tickets.patrimonionacional.es/', reservationId: R.palace, priority: 'must', description: 'לבדוק שעות פתיחה ביום ראשון וכניסות זמינות. אם צפוף – להעביר ליום שני.' }),
    a(D3, '15:30', '16:00', 'Plaza de Oriente וחזרה למלון', 'park', { place: 'Plaza de Oriente, Madrid', lat: 40.4184, lng: -3.7119 }),
    a(D3, '16:00', '17:00', 'מנוחה', 'rest', { place: HOME }),
    a(D3, '17:00', '17:45', 'Mercado de San Antón, Chueca', 'market', { place: 'Mercado de San Antón, Madrid', lat: 40.4214, lng: -3.6981 }),
    a(D3, '17:45', '18:45', 'La Once Mil – טאקוס', 'food', { place: 'La Once Mil, Madrid', address: 'Plaza de las Salesas 11 (לאימות)', reservationId: R.once, verification: 'pending', description: 'ללא הזמנה. לאמת שעות, כתובת וכניסה אחרונה. אפשר להעביר לשבת.' }),
    a(D3, '18:45', '19:30', 'הליכה ב-Chueca ו-Salesas', 'neighborhood', { place: 'Plaza de las Salesas, Madrid', lat: 40.4243, lng: -3.695 }),
    a(D3, '19:30', '21:00', 'אספרסו מרטיני – Expreso Martínez', 'cocktails', { place: 'Expreso Martínez, Calle Trafalgar 17, Madrid', address: 'Calle Trafalgar 17 (לאימות)', verification: 'pending' }),
    a(D3, '21:00', undefined, 'ארוחת ערב קלילה (אופציונלי)', 'food', { priority: 'optional' }),
    // DAY 4
    a(D4, '09:30', '10:00', 'יציאה מהמלון', 'transport'),
    a(D4, '10:00', '11:00', 'מאפיית Obrar', 'bakery', { place: 'Obrar, Calle de Galileo 9, Madrid', address: 'Calle de Galileo 9', url: 'https://www.instagram.com/obrarmadrid/', verification: 'pending', description: 'קרואסונים, מילפיי ומאפים עונתיים. לאמת שעות ביום שני.' }),
    a(D4, '11:00', '13:00', 'שכונת Malasaña', 'neighborhood', { place: 'Plaza del Dos de Mayo, Madrid', lat: 40.4269, lng: -3.7046, description: 'Calle del Pez, Velarde, Espíritu Santo, Plaza del Dos de Mayo, וינטג׳ ובוטיקים.' }),
    a(D4, '13:00', '14:30', 'צהריים טאפאס (לא נבחרה מסעדה)', 'food', { verification: 'pending' }),
    a(D4, '14:30', '16:30', 'שופינג וזמן חופשי', 'shopping'),
    a(D4, '16:30', '18:00', 'שקיעה ב-Templo de Debod ו-Parque del Oeste', 'park', { place: 'Templo de Debod, Madrid', lat: 40.424, lng: -3.7177, priority: 'must' }),
    a(D4, '18:00', '20:00', 'חזרה למלון, מנוחה ואריזה', 'rest', { place: HOME }),
    a(D4, '20:15', undefined, 'יציאה לארוחת ערב', 'transport'),
    a(D4, '21:00', '23:00', 'ארוחת ערב – טאפאס ב-Calle Ponzano / Chamberí', 'food', { place: 'Calle de Ponzano, Madrid', lat: 40.4405, lng: -3.7025, verification: 'proposed', description: 'התוכנית הבטוחה – לא סומכים על LANA.', alternatives: 'אם יתפנה מקום ב-LANA (רשימת המתנה, Calle Ponzano 59 לאימות) – אותו רחוב, אפשר לעבור.' }),
    // DAY 5
    a(D5, '07:30', '08:00', 'השכמה והתארגנות', 'rest'),
    a(D5, '08:00', '08:30', 'ארוחת בוקר וצ׳ק-אאוט', 'hotel', { reservationId: R.hotel, fixed: true, verification: 'confirmed' }),
    a(D5, '08:40', '09:00', 'הגעה למשרד השכרת הרכב', 'car', { place: 'Plaza de España, Madrid', reservationId: R.car, verification: 'pending' }),
    a(D5, '09:00', '09:30', 'איסוף ובדיקת הרכב', 'car', { reservationId: R.car, fixed: true, verification: 'confirmed' }),
    a(D5, '09:30', '10:30', 'נסיעה מדריד → טולדו', 'transport', { travelMode: 'driving', place: 'Mirador del Valle, Toledo' }),
    a(D5, '10:30', '11:00', 'Mirador del Valle', 'park', { place: 'Mirador del Valle, Toledo', lat: 39.8506, lng: -4.0186, travelMode: 'driving', description: 'תצפית פנורמית על טולדו ונהר הטאחו.', priority: 'must' }),
    a(D5, '11:00', '11:20', 'חניה: Parking Palacio de Congresos – Miradero', 'car', { place: 'Parking Palacio de Congresos Miradero Toledo', lat: 39.8607, lng: -4.023, travelMode: 'driving', description: 'לא להיכנס עם הרכב לסמטאות העיר העתיקה.' }),
    a(D5, '11:20', '11:45', 'Plaza de Zocodover והמרכז ההיסטורי', 'landmark', { place: 'Plaza de Zocodover, Toledo', lat: 39.8584, lng: -4.0225 }),
    a(D5, '11:45', '12:30', 'Catedral Primada de Toledo', 'landmark', { place: 'Catedral Primada de Toledo', lat: 39.857, lng: -4.0237, priority: 'must' }),
    a(D5, '12:30', '13:15', 'הרובע היהודי ו-Santa María la Blanca', 'landmark', { place: 'Sinagoga de Santa María la Blanca, Toledo', lat: 39.8565, lng: -4.0298, priority: 'must' }),
    a(D5, '13:15', '13:45', 'Monasterio San Juan de los Reyes', 'landmark', { place: 'Monasterio de San Juan de los Reyes, Toledo', lat: 39.8577, lng: -4.0306, priority: 'optional' }),
    a(D5, '13:45', '14:45', 'צהריים בטולדו (לא נבחרה מסעדה)', 'food', { verification: 'pending' }),
    a(D5, '14:45', '15:15', 'מרציפן, מזכרות וקפה', 'shopping'),
    a(D5, '15:15', '15:30', 'חזרה לרכב', 'car'),
    a(D5, '15:30', '16:45', 'יציאה מטולדו לשדה התעופה', 'transport', { travelMode: 'driving', place: 'Madrid-Barajas Airport', priority: 'must', description: 'הערכה בסיסית: ~91 ק״מ, ~58 דק׳ בלי פקקים. אם יש עיכוב – לצאת מוקדם יותר.' }),
    a(D5, '16:45', '17:30', 'תדלוק והחזרת הרכב', 'car', { reservationId: R.car, verification: 'pending', description: 'מיקום ההחזרה המדויק: ממתין.' }),
    a(D5, '17:30', '18:00', 'מעבר לטרמינל', 'transport'),
    a(D5, '18:20', undefined, 'מועד אחרון להגעה לטרמינל', 'flight', { fixed: true, priority: 'must', verification: 'confirmed', description: 'יעד: 17:30–18:00.' }),
    a(D5, '21:45', undefined, 'טיסה IB1873 → תל אביב', 'flight', { place: 'Madrid-Barajas Airport', lat: 40.4839, lng: -3.568, fixed: true, verification: 'confirmed', reservationId: R.ret, priority: 'must' }),
  ];

  const now = new Date().toISOString();
  return {
    id: 'madrid-2026',
    name: 'Madrid & Toledo — Christmas Edition',
    subtitle: 'Shir & Yoni’s Winter Getaway',
    destination: 'מדריד וטולדו, ספרד',
    startDate: D1, endDate: D5,
    timezone: 'Europe/Madrid', homeTz: 'Asia/Jerusalem',
    travelers: ['שיר', 'יוני'],
    home: { name: 'מקום הלינה', address: HOME, lat: 40.4204, lng: -3.7068 },
    budgetPerDay: 250,
    deadline: { label: 'הגעה אחרונה לטרמינל – טיסה IB1873', date: D5, time: '18:20' },
    days: [
      { date: D1, title: 'Welcome to Madrid', titleHe: 'נחיתה במדריד ואווירת כריסמס', theme: 'נחיתה, המרכז ההיסטורי, שווקי כריסמס ויום ראשון רגוע.', route: 'Gran Vía 54 → San Ginés → Puerta del Sol → Plaza Mayor → Mercado de San Miguel → Gran Vía 54 → Plaza de España', routeEstimate: '~5.1 ק״מ, ~61 דק׳ הליכה (הערכה קודמת, בלי עצירות)' },
      { date: D2, title: 'Elegant Madrid', titleHe: 'רטירו, סלמנקה וקולינריה', theme: 'פארקים, ארכיטקטורה, אופנה, אוכל יפני וארוחת שף.', route: 'Gran Vía 54 → Cibeles → Puerta de Alcalá → Retiro → Akiro → Mercado de la Paz → Salamanca → Recoletos → מלון → RURAL', routeEstimate: '~6.5 ק״מ, ~78 דק׳ הליכה (הערכה קודמת)' },
      { date: D3, title: 'Royal & Local Madrid', titleHe: 'שוק הפשפשים, מדריד המלכותית וטאפאס', theme: 'שווקים מקומיים, מדריד ההיסטורית, טאקוס וקוקטיילים.', route: 'Gran Vía 54 → El Rastro → La Latina → Casa Lucio → Almudena → Palacio Real → מלון → San Antón → Salesas → Expreso Martínez', routeEstimate: '~7.3 ק״מ, ~89 דק׳ הליכה (הערכה קודמת)' },
      { date: D4, title: 'Slow Madrid', titleHe: 'מאפיות, שכונות מקומיות ושופינג', theme: 'סיור רגוע, מאפים, שופינג ושקיעה.', route: 'Gran Vía 54 → Obrar → Malasaña → Parque del Oeste → Templo de Debod → מלון → ארוחת ערב', routeEstimate: '~7.3 ק״מ, ~89 דק׳ הליכה (הערכה קודמת)' },
      { date: D5, title: 'Toledo & Goodbye', titleHe: 'טיול יום בטולדו וחזרה הביתה', theme: 'ארכיטקטורה ימי-ביניימית, מורשת יהודית, נסיעה נופית והחזרה לשדה.', route: 'Plaza de España → Mirador del Valle → Toledo → Madrid-Barajas', routeEstimate: 'מדריד → טולדו ~80 ק״מ / ~67 דק׳ · טולדו → שדה ~91 ק״מ / ~58 דק׳ (בלי פקקים)' },
    ],
    activities,
    reservations: [
      { id: R.out, kind: 'flight', title: 'טיסת הלוך TLV → MAD', status: 'confirmed', date: D1, time: '05:30', tz: 'Asia/Jerusalem', verification: 'confirmed', docIds: [],
        details: [{ label: 'הגעה לנתב״ג', value: '03:00 (שעון ישראל) – מונית עם דני' }, { label: 'נחיתה', value: '10:00 שעון מדריד' }, { label: 'חברה / מספר טיסה', value: 'לא הוזן' }, { label: 'טרמינל', value: 'לא אומת' }, { label: 'כבודה', value: 'ללא מזוודה רשומה' }] },
      { id: R.ret, kind: 'flight', title: 'טיסת חזור IB1873 MAD → TLV', status: 'confirmed', date: D5, time: '21:45', ref: '', verification: 'confirmed', docIds: [],
        details: [{ label: 'חברה', value: 'Iberia' }, { label: 'עצירה טכנית', value: 'אתונה (לפי המטייל)' }, { label: 'הגעה אחרונה לטרמינל', value: '18:20' }, { label: 'יעד הגעה', value: 'בין 17:30 ל-18:00' }, { label: 'טרמינל', value: 'לא אומת – לא להניח T4' }] },
      { id: R.hotel, kind: 'hotel', title: 'לינה – Gran Vía 54', status: 'confirmed', date: D1, time: '16:00', address: HOME, verification: 'confirmed', docIds: [],
        details: [{ label: 'צ׳ק-אין', value: '18.12 · 16:00' }, { label: 'צ׳ק-אאוט', value: '22.12 · 08:00' }, { label: 'שם המקום', value: 'לא הוזן' }] },
      { id: R.car, kind: 'car', title: 'השכרת רכב', status: 'confirmed', date: D5, time: '09:00', address: 'Plaza de España, Madrid', verification: 'pending', docIds: [],
        details: [{ label: 'איסוף', value: '22.12 · 09:00 · אזור Plaza de España' }, { label: 'כתובת מדויקת', value: 'ממתין' }, { label: 'החזרה', value: 'אזור Madrid-Barajas – מיקום מדויק ממתין' }, { label: 'חברה', value: 'לא הוזן' }, { label: 'מדיניות דלק', value: 'ממתין' }],
        notes: 'לא להשאיר דרכונים ודברי ערך ברכב.' },
      { id: R.rural, kind: 'restaurant', title: 'RURAL', status: 'confirmed', date: D2, time: '20:30', address: 'Calle Marqués de Cubas 8, Madrid', url: 'https://www.restauranterural.com/', verification: 'confirmed', docIds: [], details: [{ label: 'סועדים', value: '2' }] },
      { id: R.lana, kind: 'restaurant', title: 'LANA', status: 'waitlist', date: D4, time: '21:00', address: 'Calle Ponzano 59, Madrid (לאימות)', verification: 'pending', docIds: [], details: [{ label: 'גיבוי', value: 'טאפאס ב-Ponzano / Chamberí' }] },
      { id: R.palace, kind: 'ticket', title: 'Palacio Real – כרטיסים', status: 'not_booked', date: D3, time: '14:15', url: 'https://tickets.patrimonionacional.es/', verification: 'proposed', docIds: [], details: [] },
      { id: R.lucio, kind: 'restaurant', title: 'Casa Lucio', status: 'not_booked', date: D3, time: '13:00', address: 'Calle Cava Baja 35, Madrid', url: 'https://casalucio.es/', verification: 'proposed', docIds: [], details: [] },
      { id: R.akiro, kind: 'restaurant', title: 'Akiro Hand Roll Bar', status: 'walk_in', date: D2, time: '13:00', verification: 'pending', docIds: [], details: [] },
      { id: R.once, kind: 'restaurant', title: 'La Once Mil', status: 'walk_in', date: D3, time: '17:45', verification: 'pending', docIds: [], details: [] },
      { id: R.gines, kind: 'restaurant', title: 'Chocolatería San Ginés', status: 'walk_in', date: D1, time: '12:15', address: 'Pasadizo de San Ginés 5, Madrid', verification: 'proposed', docIds: [], details: [] },
      { id: R.storage, kind: 'storage', title: 'אחסון מזוודות', status: 'pending', date: D1, time: '12:00', url: 'https://reservas.lockandbefree.com/', verification: 'pending', docIds: [],
        details: [{ label: 'אפשרות מועדפת', value: 'לשאול את מקום הלינה' }, { label: 'חלופה', value: 'Lock & Be Free – Calle de la Flor Alta 2' }] },
    ],
    documents: [],
    checklist: [
      'צ׳ק-אין אונליין לטיסת ההלוך', '✓מונית עם דני', 'לאמת אחסון מזוודות עם מקום הלינה', 'להעלות אישור לינה',
      'להעלות מסמכי טיסת הלוך', 'להעלות מסמכי טיסת חזור', 'להעלות אישור RURAL', 'לעקוב אחרי רשימת ההמתנה ב-LANA (לא סומכים על זה)', 'להזמין כרטיסים ל-Palacio Real', 'לבדוק הזמנה ב-Casa Lucio', 'לאמת שעות Obrar',
      'לאמת שעות La Once Mil', 'לבדוק במסעדות מנות עם קיווי / אבוקדו', 'להעלות אישור השכרת רכב',
      'לאמת כתובת איסוף הרכב', 'לאמת מיקום החזרת הרכב', 'לאמת טרמינל טיסת החזור', 'להוריד מפות אופליין (Google Maps)',
      'לשמור מסמכים חשובים אופליין', 'לארוז לפני היום האחרון', 'לבדוק ביטוח נסיעות',
    ].map((t) => ({ id: id('chk'), text: t.replace('✓', ''), done: t.startsWith('✓') })),
    expenses: [],
    shopping: ['Kylie Cosmetics', 'Zara', 'Mango', 'Oysho', 'UGG', 'Alo Yoga', 'Lululemon', 'Swarovski'].map((b) => ({ id: id('shop'), brand: b, name: b, priority: 'normal' as const, bought: false })),
    places: [
      { id: id('pl'), name: 'Plaza Mayor Christmas Market', category: 'christmas', url: 'https://mercadonavidadplazamayor.com/', lat: 40.4155, lng: -3.7074, verification: 'pending' },
      { id: id('pl'), name: 'La Navideña — Plaza de España', category: 'christmas', url: 'https://www.lanavidena.com/', lat: 40.4233, lng: -3.7122, verification: 'pending' },
      { id: id('pl'), name: 'Feria Mercado de Artesanía — Paseo de Recoletos', category: 'christmas', lat: 40.4225, lng: -3.6925, verification: 'pending' },
      { id: id('pl'), name: 'Mercado de las Ranas — Barrio de las Letras', category: 'christmas', area: 'Barrio de las Letras', verification: 'pending' },
      { id: id('pl'), name: 'Pop Arq Store Christmas Edition — COAM', category: 'christmas', verification: 'pending' },
      { id: id('pl'), name: 'Naturaleza Encendida: Alicia', category: 'other', description: 'אם פועל בזמן הטיול', verification: 'pending' },
      { id: id('pl'), name: 'Azotea del Círculo de Bellas Artes', category: 'landmark', lat: 40.4185, lng: -3.6967, description: 'גג תצפית – חלופה טובה ליום גשום', verification: 'proposed' },
      { id: id('pl'), name: 'Barrio de las Letras', category: 'neighborhood', lat: 40.414, lng: -3.699, verification: 'proposed' },
      { id: id('pl'), name: 'Galería Canalejas', category: 'shopping', lat: 40.4175, lng: -3.701, verification: 'proposed' },
      { id: id('pl'), name: 'Mirador de Cibeles', category: 'landmark', lat: 40.419, lng: -3.692, verification: 'proposed' },
      { id: id('pl'), name: 'Plaza de Olavide', category: 'neighborhood', lat: 40.4325, lng: -3.702, verification: 'proposed' },
      { id: id('pl'), name: 'Parque del Oeste', category: 'park', lat: 40.427, lng: -3.723, verification: 'proposed' },
      { id: id('pl'), name: '"Parque ocio de estetica" (לזיהוי)', category: 'other', description: 'הניסוח המקורי של המטייל – עדיין לא זוהה', verification: 'pending' },
    ],
    phrases: [],
    dietary: ['שיר אלרגית לקיווי ולאבוקדו.', 'לשים לב: גוואקמולה, טאקוס וסלטים (La Once Mil, Akiro – הנד רולס עם אבוקדו), קינוחי פירות ומיצים.'],
    tips: [
      'להגיע ל-El Rastro מוקדם בבוקר.', 'שווקי הכריסמס יפים במיוחד אחרי החשכה.', 'להזמין כרטיסים ל-Palacio Real מראש.',
      'להיזהר מכייסים באזורים צפופים (Sol, Gran Vía, Rastro, מטרו).', 'דרכונים ודברי ערך – תמיד עליכם, לא ברכב.',
      'בטולדו לא להיכנס עם הרכב לרחובות הצרים – רק לחניונים המיועדים.', 'לשמור מרווח זמן מספיק לשדה התעופה.',
      'לבדוק מחירים של בשר שנמכר לפי משקל.', 'לבדוק שעות פתיחה לפני שיוצאים.', 'לבדוק את התעריף הרשמי של מונית מהשדה לפני היציאה.',
      'ארוחת צהריים בספרד מאוחרת (14:00–16:00), ערב מ-20:30 ואילך.',
    ],
    emergency: [
      { label: 'חירום אירופי', value: '112' },
      { label: 'כתובת לינה', value: HOME },
      { label: 'ביטוח נסיעות', value: '' },
      { label: 'שגרירות ישראל במדריד', value: 'לאמת ממקור רשמי' },
      { label: 'סיוע חברת ההשכרה', value: '' },
      { label: 'איש קשר אישי', value: '' },
    ],
    ai: {},
    updatedAt: now,
  };
}

export function blankTrip(name: string, start: string, end: string, tz = 'Europe/Madrid'): Trip {
  const days = [];
  for (let d = new Date(start + 'T12:00:00Z'); d <= new Date(end + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    days.push({ date: iso, title: '', titleHe: `יום ${days.length + 1}` });
  }
  return {
    id: 'trip-' + Math.random().toString(36).slice(2, 9), name, subtitle: '', destination: name, startDate: start, endDate: end,
    timezone: tz, homeTz: 'Asia/Jerusalem', travelers: [], home: { name: 'מקום הלינה', address: '' }, days, activities: [],
    reservations: [], documents: [], checklist: [], expenses: [], shopping: [], places: [], phrases: [], tips: [], dietary: [],
    emergency: [{ label: 'חירום', value: '112' }], ai: {}, updatedAt: new Date().toISOString(),
  };
}
