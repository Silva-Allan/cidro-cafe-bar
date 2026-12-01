import { describe, expect, it } from 'vitest';
import { nextOpenDate, timesFor, upcomingBrunches, upcomingRodizios } from '../src/lib/reserve';

const sp = (iso: string, time = '12:00') => new Date(`${iso}T${time}:00-03:00`);
const r = { anchor: '2026-12-05', everyDays: 14, skip: [] as string[], from: '19:30', to: '23:00' };

describe('reserve', () => {
  it('próximos rodízios, pulando datas canceladas', () => {
    expect(upcomingRodizios(sp('2026-11-29'), r)).toEqual(['2026-12-05', '2026-12-19', '2027-01-02', '2027-01-16']);
    expect(upcomingRodizios(sp('2026-11-29'), { ...r, skip: ['2026-12-19'] }, 2)).toEqual(['2026-12-05', '2027-01-02']);
  });
  it('próximos brunches atravessam o ano', () => {
    expect(upcomingBrunches(sp('2026-11-29'), { to: '14:00' })).toEqual(['2026-12-13', '2027-01-10', '2027-02-14']);
  });
  it('data padrão da mesa: próximo dia aberto com horário à frente', () => {
    expect(nextOpenDate(sp('2026-11-29'))).toBe('2026-12-01'); // domingo → terça
    expect(nextOpenDate(sp('2026-12-01', '16:00'))).toBe('2026-12-01'); // terça à tarde → hoje
    expect(nextOpenDate(sp('2026-12-01', '21:30'))).toBe('2026-12-02'); // terça, tarde demais → quarta
    expect(nextOpenDate(sp('2026-12-05', '17:00'))).toBe('2026-12-08'); // sábado após 16h30 → terça
  });
  it('horários por tipo e dia', () => {
    expect(timesFor('mesa', '2026-12-01')[0]).toBe('15:00'); // terça
    expect(timesFor('mesa', '2026-12-01').at(-1)).toBe('22:00');
    expect(timesFor('mesa', '2026-12-05').at(-1)).toBe('17:30'); // sábado: só a tarde
    expect(timesFor('mesa', '2026-12-07')).toEqual([]); // segunda: fechado
    expect(timesFor('mesa', '2026-12-06')).toEqual([]); // domingo
    expect(timesFor('rodizio', '2026-12-05')).toEqual(['19:30', '20:00', '20:30', '21:00', '21:30']);
    expect(timesFor('brunch', '2026-12-13')).toEqual(['11:00', '11:30', '12:00', '12:30', '13:00']);
  });
});
