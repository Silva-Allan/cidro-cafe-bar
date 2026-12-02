import type { Moment, Rodizio } from '../data/schema';
import { BRUNCH, isBrunchDay, isRodizioDay } from './agenda';
import { addDays, fmtHour, hm, WEEKDAYS, zoned, type IsoDate } from './time';

type RodizioCfg = Pick<Rodizio, 'anchor' | 'everyDays' | 'skip' | 'from' | 'to'>;

export type SlotKind = 'cafe-bar' | 'cafe' | 'rodizio' | 'brunch';

export interface Slot {
  kind: SlotKind;
  from: number; // minutos
  to: number;
}

/** Faixas de funcionamento de um dia, em ordem. */
export function slotsFor(date: IsoDate, weekday: number, r: RodizioCfg): Slot[] {
  if (weekday >= 2 && weekday <= 5) return [{ kind: 'cafe-bar', from: hm('15:00'), to: hm('23:00') }];
  if (weekday === 6) {
    const s: Slot[] = [{ kind: 'cafe', from: hm('15:00'), to: hm('18:30') }];
    if (isRodizioDay(date, r)) s.push({ kind: 'rodizio', from: hm(r.from), to: hm(r.to) });
    return s;
  }
  if (weekday === 0 && isBrunchDay(date)) return [{ kind: 'brunch', from: hm(BRUNCH.from), to: hm(BRUNCH.to) }];
  return [];
}

export interface Status {
  open: boolean;
  /** "Aberto agora · bar até 23h" / "Fechado · abre terça às 15h" */
  label: string;
}

const OPEN_LABEL: Record<SlotKind, (to: number) => string> = {
  'cafe-bar': (to) => `Aberto agora · bar até ${fmtHour(to)}`,
  cafe: (to) => `Aberto agora · café e bar até ${fmtHour(to)}`,
  rodizio: (to) => `Rodízio agora · até ${fmtHour(to)}`,
  brunch: (to) => `Brunch agora · até ${fmtHour(to)}`,
};

/** Status para o cabeçalho, calculado no fuso da casa. */
export function status(now: Date, r: RodizioCfg): Status {
  const z = zoned(now);
  const today = slotsFor(z.date, z.weekday, r);
  const current = today.find((s) => z.minutes >= s.from && z.minutes < s.to);
  if (current) return { open: true, label: OPEN_LABEL[current.kind](current.to) };

  const laterToday = today.find((s) => s.from > z.minutes);
  if (laterToday) return { open: false, label: `Fechado · abre hoje às ${fmtHour(laterToday.from)}` };

  for (let i = 1; i <= 14; i++) {
    const date = addDays(z.date, i);
    const wd = (z.weekday + i) % 7;
    const first = slotsFor(date, wd, r)[0];
    if (first) {
      const day = i === 1 ? 'amanhã' : WEEKDAYS[wd];
      return { open: false, label: `Fechado · abre ${day} às ${fmtHour(first.from)}` };
    }
  }
  return { open: false, label: 'Fechado' };
}

/**
 * Momento do cardápio que faz sentido agora.
 * Ter–sex: tarde até 19h, jantar até 22h30, depois bar.
 * Sábado: tarde até 18h30, bar depois. Fora do horário: tarde.
 */
export function currentMoment(now: Date): Moment {
  const { weekday, minutes } = zoned(now);
  return momentAt(weekday, minutes) as Moment;
}

/**
 * Regra pura (sem imports nem tipos externos): o script inline do <head> do
 * cardápio embute esta função via `momentAt.toString()`, para escolher a aba
 * antes da primeira pintura. Os testes cobrem esta mesma função.
 */
export function momentAt(weekday: number, minutes: number): string {
  if (weekday >= 2 && weekday <= 5) {
    if (minutes >= 1350 && minutes < 1380) return 'bar'; // 22h30–23h
    if (minutes >= 1140 && minutes < 1350) return 'jantar'; // 19h–22h30
    return 'tarde';
  }
  if (weekday === 6 && minutes >= 1110 && minutes < 1380) return 'bar'; // sáb 18h30–23h
  return 'tarde';
}
