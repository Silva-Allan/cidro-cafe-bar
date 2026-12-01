/**
 * Utilitários de calendário no fuso da casa (America/Sao_Paulo).
 * Datas de calendário são strings "AAAA-MM-DD"; a aritmética usa Date em UTC
 * para nunca depender do fuso da máquina que roda o código.
 */
export const TZ = 'America/Sao_Paulo';

export type IsoDate = string; // "AAAA-MM-DD"

export interface Zoned {
  date: IsoDate;
  /** 0 = domingo … 6 = sábado */
  weekday: number;
  /** minutos desde 00:00 no fuso da casa */
  minutes: number;
}

const fmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Converte um instante para data/dia da semana/minutos no fuso da casa. */
export function zoned(instant: Date): Zoned {
  const p = Object.fromEntries(fmt.formatToParts(instant).map((x) => [x.type, x.value]));
  const date = `${p.year}-${p.month}-${p.day}`;
  return { date, weekday: weekdayOf(date), minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function toUtc(iso: IsoDate): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y!, m! - 1, d!);
}

function fromUtc(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(iso: IsoDate, n: number): IsoDate {
  return fromUtc(toUtc(iso) + n * 86_400_000);
}

export function diffDays(a: IsoDate, b: IsoDate): number {
  return Math.round((toUtc(a) - toUtc(b)) / 86_400_000);
}

export function weekdayOf(iso: IsoDate): number {
  return new Date(toUtc(iso)).getUTCDay();
}

/** "19:30" → 1170 */
export function hm(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h! * 60 + m!;
}

/** 1170 → "19h30"; 900 → "15h" */
export function fmtHour(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`;
}

export const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const;

/** "2026-12-05" → "05/12" */
export function fmtDayMonth(iso: IsoDate): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "2026-12-05" → "Sábado, 05 de dezembro" */
export function fmtLongDate(iso: IsoDate): string {
  const [, m, d] = iso.split('-');
  const wd = WEEKDAYS[weekdayOf(iso)]!;
  return `${wd[0]!.toUpperCase()}${wd.slice(1)}, ${d} de ${MONTHS[Number(m) - 1]}`;
}

/** "2026-12-05" → "sábado, 05/12" */
export function fmtWeekdayDate(iso: IsoDate): string {
  return `${WEEKDAYS[weekdayOf(iso)]}, ${fmtDayMonth(iso)}`;
}
