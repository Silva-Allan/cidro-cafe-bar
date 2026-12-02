import { describe, expect, it } from 'vitest';
import { currentMoment, momentAt, status } from '../src/lib/hours';
import { reservationMessage, waLink } from '../src/lib/whatsapp';

const sp = (iso: string, time: string) => new Date(`${iso}T${time}:00-03:00`);
const r = { anchor: '2026-12-05', everyDays: 14, skip: [] as string[], from: '19:30', to: '23:00' };

// Calendário de referência: 01/12/2026 é terça; 05/12 sábado de rodízio; 12/12 sábado sem rodízio;
// 13/12 é 2º domingo (brunch); 06/12 domingo comum; 07/12 segunda.

describe('status', () => {
  it('terça à tarde: aberto, bar até 23h', () => {
    expect(status(sp('2026-12-01', '16:00'), r)).toEqual({ open: true, label: 'Aberto agora · bar até 23h' });
  });
  it('terça de manhã: abre hoje às 15h', () => {
    expect(status(sp('2026-12-01', '10:00'), r).label).toBe('Fechado · abre hoje às 15h');
  });
  it('sexta 23h: fecha e abre amanhã (sábado) às 15h', () => {
    expect(status(sp('2026-12-04', '23:00'), r)).toEqual({ open: false, label: 'Fechado · abre amanhã às 15h' });
  });
  it('sábado de café: até 18h30', () => {
    expect(status(sp('2026-12-05', '17:00'), r).label).toBe('Aberto agora · café e bar até 18h30');
  });
  it('sábado de rodízio, no intervalo: abre hoje às 19h30', () => {
    expect(status(sp('2026-12-05', '19:00'), r).label).toBe('Fechado · abre hoje às 19h30');
  });
  it('sábado de rodízio, durante', () => {
    expect(status(sp('2026-12-05', '21:00'), r)).toEqual({ open: true, label: 'Rodízio agora · até 23h' });
  });
  it('sábado sem rodízio, à noite: domingo comum e segunda pulam até terça', () => {
    expect(status(sp('2026-12-12', '20:00'), r).label).toBe('Fechado · abre amanhã às 11h30'); // 13/12 é brunch
    expect(status(sp('2026-12-05', '23:30'), r).label).toBe('Fechado · abre terça às 15h'); // 06/12 sem brunch
  });
  it('2º domingo: brunch', () => {
    expect(status(sp('2026-12-13', '12:00'), r)).toEqual({ open: true, label: 'Brunch agora · até 14h' });
  });
  it('segunda: abre amanhã', () => {
    expect(status(sp('2026-12-07', '16:00'), r).label).toBe('Fechado · abre amanhã às 15h');
  });
  it('domingo comum: abre terça', () => {
    expect(status(sp('2026-12-06', '12:00'), r).label).toBe('Fechado · abre terça às 15h');
  });
  it('usa o fuso da casa, não o da máquina', () => {
    // 2026-12-02T01:30Z = terça 22:30 em SP (aberto)
    expect(status(new Date('2026-12-02T01:30:00Z'), r).open).toBe(true);
    // 2026-12-02T02:30Z = terça 23:30 em SP (fechado)
    expect(status(new Date('2026-12-02T02:30:00Z'), r).open).toBe(false);
  });
});

describe('currentMoment', () => {
  it.each([
    ['2026-12-01', '16:00', 'tarde'],
    ['2026-12-01', '19:00', 'jantar'],
    ['2026-12-01', '22:29', 'jantar'],
    ['2026-12-01', '22:45', 'bar'],
    ['2026-12-01', '23:30', 'tarde'],
    ['2026-12-05', '17:00', 'tarde'],
    ['2026-12-05', '20:00', 'bar'],
    ['2026-12-07', '20:00', 'tarde'],
  ])('%s %s → %s', (d, t, m) => {
    expect(currentMoment(sp(d, t))).toBe(m);
  });
  it('momentAt é autocontido (o script inline do <head> o embute como texto)', () => {
    const fn = new Function(`return (${momentAt.toString()})`)() as typeof momentAt;
    for (let wd = 0; wd < 7; wd++) for (let min = 0; min < 1440; min += 15) expect(fn(wd, min)).toBe(momentAt(wd, min));
  });
});

describe('whatsapp', () => {
  it('mensagem do exemplo da especificação', () => {
    expect(reservationMessage({ kind: 'rodizio', date: '2026-12-05', time: '20:00', people: 4 })).toBe(
      'Olá! Gostaria de reservar o rodízio de sábado, 05/12, para 4 pessoas, às 20h.',
    );
  });
  it('mesa, 1 pessoa, horário quebrado', () => {
    expect(reservationMessage({ kind: 'mesa', date: '2026-12-01', time: '19:30', people: 1 })).toBe(
      'Olá! Gostaria de reservar uma mesa para terça, 01/12, para 1 pessoa, às 19h30.',
    );
  });
  it('link com e sem texto', () => {
    expect(waLink()).toBe('https://wa.me/5549984000101');
    expect(waLink('Olá! 4 pessoas')).toBe('https://wa.me/5549984000101?text=Ol%C3%A1!%204%20pessoas');
  });
});
