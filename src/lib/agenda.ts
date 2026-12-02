import type { Brunch, Reservas, Rodizio } from '../data/schema';
import { addDays, diffDays, hm, weekdayOf, zoned, type IsoDate } from './time';

/** O rodízio acontece nesta data? (âncora + múltiplos de `everyDays`, fora de `skip`) */
export function isRodizioDay(date: IsoDate, r: Pick<Rodizio, 'anchor' | 'everyDays' | 'skip'>): boolean {
  const d = diffDays(date, r.anchor);
  return d >= 0 && d % r.everyDays === 0 && !r.skip.includes(date);
}

/**
 * Próxima data de rodízio a partir de `now` (no fuso da casa).
 * Se hoje é dia de rodízio e ele ainda não terminou, retorna hoje.
 */
export function nextRodizio(now: Date, r: Pick<Rodizio, 'anchor' | 'everyDays' | 'skip' | 'to'>): IsoDate {
  const z = zoned(now);
  let date = z.date;
  if (z.minutes >= hm(r.to)) date = addDays(date, 1);

  // primeira ocorrência da série em ou depois de `date`
  const d = diffDays(date, r.anchor);
  let candidate = d <= 0 ? r.anchor : addDays(r.anchor, Math.ceil(d / r.everyDays) * r.everyDays);
  // pula datas canceladas (limite de segurança: 5 anos)
  for (let i = 0; i < 130 && r.skip.includes(candidate); i++) candidate = addDays(candidate, r.everyDays);
  return candidate;
}

/**
 * Horário do brunch. Repete `brunch.from`/`brunch.to` do menu.json para o script do
 * cabeçalho não carregar o JSON inteiro; um teste garante que os dois batem.
 */
export const BRUNCH = { from: '11:30', to: '14:00' } as const;

/** 2º domingo do mês de `year`/`month` (1–12). */
export function secondSunday(year: number, month: number): IsoDate {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const offset = (7 - weekdayOf(first)) % 7; // dias até o 1º domingo
  return addDays(first, offset + 7);
}

export function isBrunchDay(date: IsoDate): boolean {
  const [y, m] = date.split('-').map(Number);
  return secondSunday(y!, m!) === date;
}

/** Próximo brunch (2º domingo) a partir de `now`. Hoje conta enquanto não terminou. */
export function nextBrunch(now: Date, b: Pick<Brunch, 'to'>): IsoDate {
  const z = zoned(now);
  const [y, m] = z.date.split('-').map(Number) as [number, number];
  const thisMonth = secondSunday(y, m);
  const stillAhead = thisMonth > z.date || (thisMonth === z.date && z.minutes < hm(b.to));
  if (stillAhead) return thisMonth;
  return m === 12 ? secondSunday(y + 1, 1) : secondSunday(y, m + 1);
}

/**
 * Instante de uma data/hora de São Paulo. Usa o deslocamento fixo −03:00: o Brasil
 * não tem horário de verão desde 2019 (se voltar, é aqui que se ajusta).
 */
export function spInstant(date: IsoDate, time: string): Date {
  return new Date(`${date}T${time}:00-03:00`);
}

export interface Janela {
  /** data do evento */
  date: IsoDate;
  /** quando as reservas abrem */
  abre: Date;
  /** início do evento (as reservas fecham aqui) */
  comeca: Date;
}

export function janela(date: IsoDate, from: string, r: Reservas): Janela {
  return { date, abre: spInstant(addDays(date, -r.abreDiasAntes), r.abreAs), comeca: spInstant(date, from) };
}

export type EstadoReserva = 'em-breve' | 'aberta';

/**
 * Próximo evento que ainda não começou, dentre as datas dadas (em ordem), e o estado
 * da reserva dele: 'em-breve' (a janela ainda não abriu) ou 'aberta'.
 */
export function proximaJanela(
  now: Date,
  datas: IsoDate[],
  from: string,
  r: Reservas,
): { janela: Janela; estado: EstadoReserva } | null {
  for (const d of datas) {
    const j = janela(d, from, r);
    if (now < j.comeca) return { janela: j, estado: now < j.abre ? 'em-breve' : 'aberta' };
  }
  return null;
}

/** Tempo restante em dias, horas, minutos e segundos (nunca negativo). */
export function restante(ms: number): { d: number; h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}
