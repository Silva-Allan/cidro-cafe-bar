/** Apoio dos cartões-convite do Ato 5 (contagem e janela de reservas). */
import type { Brunch, Rodizio } from '../data/schema';
import { proximaJanela, restante } from './agenda';
import { upcomingBrunches, upcomingRodizios } from './reserve';
import { fmtHour, fmtLongDate, fmtWeekdayDate, zoned, type IsoDate } from './time';

export { proximaJanela, restante };

/** Próximas datas do evento, em ordem (o suficiente para atravessar a janela atual). */
export function upcomingDates(kind: 'rodizio' | 'brunch', now: Date, ev: Rodizio | Brunch): IsoDate[] {
  return kind === 'rodizio' ? upcomingRodizios(now, ev as Rodizio, 4) : upcomingBrunches(now, ev as Brunch, 3);
}

/** "Sábado, 05 de dezembro" */
export const dataLonga = (d: IsoDate) => fmtLongDate(d);
/** "sábado, 05/12" */
export const dataCurta = (d: IsoDate) => fmtWeekdayDate(d);

/** "sábado, 28/11, às 10h" (no fuso da casa) */
export function quando(instante: Date): string {
  const z = zoned(instante);
  return `${fmtWeekdayDate(z.date)}, às ${fmtHour(z.minutes)}`;
}

/** "sáb., 28/11, 10h": cabe no botão */
export function quandoCurto(instante: Date): string {
  const z = zoned(instante);
  const [wd, dm] = fmtWeekdayDate(z.date).split(', ');
  return `${wd!.slice(0, 3)}., ${dm}, ${fmtHour(z.minutes)}`;
}
