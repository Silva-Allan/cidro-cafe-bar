import { describe, expect, it } from 'vitest';
import { janela, proximaJanela, restante, spInstant } from '../src/lib/agenda';

const sp = (iso: string, time = '12:00') => new Date(`${iso}T${time}:00-03:00`);
const R = { abreDiasAntes: 7, abreAs: '10:00' };

describe('janela de reservas', () => {
  it('abre 7 dias antes às 10h e fecha no início do evento', () => {
    const j = janela('2026-12-05', '19:30', R);
    expect(j.abre.toISOString()).toBe('2026-11-28T13:00:00.000Z'); // 28/11 10h em SP
    expect(j.comeca.toISOString()).toBe('2026-12-05T22:30:00.000Z'); // 05/12 19h30 em SP
  });
  it('spInstant independe do fuso da máquina', () => {
    expect(spInstant('2026-12-13', '11:00').toISOString()).toBe('2026-12-13T14:00:00.000Z');
  });
  it('em-breve antes de abrir; aberta depois; o próximo evento depois de começar', () => {
    const datas = ['2026-12-05', '2026-12-19'];
    expect(proximaJanela(sp('2026-11-28', '09:59'), datas, '19:30', R)).toMatchObject({ estado: 'em-breve', janela: { date: '2026-12-05' } });
    expect(proximaJanela(sp('2026-11-28', '10:00'), datas, '19:30', R)).toMatchObject({ estado: 'aberta', janela: { date: '2026-12-05' } });
    expect(proximaJanela(sp('2026-12-05', '19:29'), datas, '19:30', R)).toMatchObject({ estado: 'aberta', janela: { date: '2026-12-05' } });
    // começou o de 05/12: passa para 19/12, cuja janela abre só em 12/12
    expect(proximaJanela(sp('2026-12-05', '19:30'), datas, '19:30', R)).toMatchObject({ estado: 'em-breve', janela: { date: '2026-12-19' } });
  });
  it('sem datas futuras: null', () => {
    expect(proximaJanela(sp('2027-01-01'), ['2026-12-05'], '19:30', R)).toBeNull();
  });
  it('restante', () => {
    expect(restante(((2 * 24 + 3) * 60 + 4) * 60_000 + 5_000)).toEqual({ d: 2, h: 3, m: 4, s: 5 });
    expect(restante(-1000)).toEqual({ d: 0, h: 0, m: 0, s: 0 });
  });
});
