import { fmtWeekdayDate, type IsoDate } from './time';

export const WHATSAPP_NUMBER = '5549984000101';

/** Link wa.me; sem mensagem, abre a conversa vazia. */
export function waLink(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export type ReservationKind = 'mesa' | 'rodizio' | 'brunch';

export interface Reservation {
  kind: ReservationKind;
  date: IsoDate;
  /** "20:00" ou "20h" */
  time: string;
  people: number;
}

const WHAT: Record<ReservationKind, (date: string) => string> = {
  mesa: (d) => `uma mesa para ${d}`,
  rodizio: (d) => `o rodízio de ${d}`,
  brunch: (d) => `o brunch de ${d}`,
};

/** "20:00" → "20h"; "19:30" → "19h30"; "20h" fica como está. */
function fmtTime(t: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (!m) return t;
  return m[2] === '00' ? `${Number(m[1])}h` : `${Number(m[1])}h${m[2]}`;
}

/** "Olá! Gostaria de reservar o rodízio de sábado, 05/12, para 4 pessoas, às 20h." */
export function reservationMessage(r: Reservation): string {
  const people = r.people === 1 ? '1 pessoa' : `${r.people} pessoas`;
  return `Olá! Gostaria de reservar ${WHAT[r.kind](fmtWeekdayDate(r.date))}, para ${people}, às ${fmtTime(r.time)}.`;
}
