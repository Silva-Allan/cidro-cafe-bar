import type { Brunch, Rodizio } from '../data/schema';
import { BRUNCH, isRodizioDay, nextBrunch, nextRodizio, secondSunday } from './agenda';
import { addDays, fmtHour, hm, weekdayOf, zoned, type IsoDate } from './time';
import type { ReservationKind } from './whatsapp';

type R = Pick<Rodizio, 'anchor' | 'everyDays' | 'skip' | 'from' | 'to'>;

/** Próximas `n` datas de rodízio (a primeira pode ser hoje). */
export function upcomingRodizios(now: Date, r: R, n = 4): IsoDate[] {
  const out: IsoDate[] = [];
  let d = nextRodizio(now, r);
  for (let guard = 0; out.length < n && guard < 200; guard++) {
    if (isRodizioDay(d, r)) out.push(d);
    d = addDays(d, r.everyDays);
  }
  return out;
}

/** Próximos `n` brunches (2º domingo). */
export function upcomingBrunches(now: Date, b: Pick<Brunch, 'to'>, n = 3): IsoDate[] {
  const first = nextBrunch(now, b);
  const out = [first];
  let [y, m] = first.split('-').map(Number) as [number, number];
  while (out.length < n) {
    m++;
    if (m > 12) { m = 1; y++; }
    out.push(secondSunday(y, m));
  }
  return out;
}

function range(from: string, to: string, stepMin = 30): string[] {
  const out: string[] = [];
  for (let t = hm(from); t <= hm(to); t += stepMin) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
  }
  return out;
}

/**
 * Horários que fazem sentido reservar, em "HH:MM".
 * Mesa: ter–sex 15h–22h; sábado só a tarde (15h–17h30). Rodízio: 19h30–21h30. Brunch: 11h30–13h.
 * Dia fechado: lista vazia.
 */
export function timesFor(kind: ReservationKind, date: IsoDate): string[] {
  const wd = weekdayOf(date);
  if (kind === 'rodizio') return range('19:30', '21:30');
  if (kind === 'brunch') return range(BRUNCH.from, '13:00');
  if (wd >= 2 && wd <= 5) return range('15:00', '22:00');
  if (wd === 6) return range('15:00', '17:30');
  return [];
}

/**
 * Primeiro dia com mesa disponível: hoje, se ainda houver horário com pelo menos
 * 1 h de antecedência; senão, o próximo dia aberto.
 */
export function nextOpenDate(now: Date): IsoDate {
  const z = zoned(now);
  for (let i = 0; i < 14; i++) {
    const d = addDays(z.date, i);
    const times = timesFor('mesa', d);
    if (times.length && (i > 0 || hm(times.at(-1)!) >= z.minutes + 60)) return d;
  }
  return z.date;
}

/** Hoje, no fuso da casa (para o `min` do campo de data). */
export function today(now: Date): IsoDate {
  return zoned(now).date;
}

export function label(t: string): string {
  return fmtHour(hm(t));
}
