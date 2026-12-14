import { useEffect, useState } from 'react';

export interface DayWx { date: string; max: number; min: number; code: number; rain: number }
const KEY = 'wx-cache';

const CODES: [number[], string, string][] = [
  [[0], 'בהיר', '☀️'], [[1, 2], 'מעונן חלקית', '⛅'], [[3], 'מעונן', '☁️'], [[45, 48], 'ערפל', '🌫️'],
  [[51, 53, 55, 56, 57], 'טפטוף', '🌦️'], [[61, 63, 65, 66, 67, 80, 81, 82], 'גשם', '🌧️'], [[71, 73, 75, 77, 85, 86], 'שלג', '❄️'], [[95, 96, 99], 'סופת רעמים', '⛈️'],
];
export const wxText = (code: number) => { const f = CODES.find(([c]) => c.includes(code)); return f ? { he: f[1], icon: f[2] } : { he: '', icon: '🌡️' }; };

/** Free Open-Meteo forecast (no key). Returns cached data offline. */
export function useWeather(lat = 40.4168, lng = -3.7038) {
  const [data, setData] = useState<{ days: DayWx[]; now?: number; at: string } | null>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; }
  });
  useEffect(() => {
    if (data && Date.now() - new Date(data.at).getTime() < 30 * 60000) return;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&current=temperature_2m&timezone=Europe%2FMadrid&forecast_days=16`;
    fetch(url).then((r) => r.json()).then((j) => {
      const days: DayWx[] = j.daily.time.map((d: string, i: number) => ({ date: d, max: Math.round(j.daily.temperature_2m_max[i]), min: Math.round(j.daily.temperature_2m_min[i]), code: j.daily.weather_code[i], rain: j.daily.precipitation_probability_max[i] ?? 0 }));
      const v = { days, now: j.current?.temperature_2m, at: new Date().toISOString() };
      setData(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ }
    }).catch(() => {});
  }, [lat, lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return data;
}
