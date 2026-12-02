import { describe, expect, it } from 'vitest';
import { BRUNCH, isBrunchDay, isRodizioDay, nextBrunch, nextRodizio, secondSunday } from '../src/lib/agenda';
import { menu } from '../src/data/menu';

/** Instante a partir de horário local de São Paulo (UTC−3, sem horário de verão). */
const sp = (iso: string, time = '12:00') => new Date(`${iso}T${time}:00-03:00`);

const r = { anchor: '2026-12-05', everyDays: 14, skip: [] as string[], to: '23:00' };

describe('nextRodizio', () => {
  it('antes da âncora, retorna a âncora', () => {
    expect(nextRodizio(sp('2026-11-29'), r)).toBe('2026-12-05');
  });
  it('no dia, antes do fim, retorna hoje', () => {
    expect(nextRodizio(sp('2026-12-05', '22:59'), r)).toBe('2026-12-05');
  });
  it('no dia, depois do fim, pula 14 dias', () => {
    expect(nextRodizio(sp('2026-12-05', '23:00'), r)).toBe('2026-12-19');
  });
  it('no sábado intermediário, aponta o próximo da série', () => {
    expect(nextRodizio(sp('2026-12-12'), r)).toBe('2026-12-19');
  });
  it('atravessa a virada do ano', () => {
    expect(nextRodizio(sp('2026-12-20'), r)).toBe('2027-01-02');
  });
  it('respeita skip, inclusive datas seguidas', () => {
    const s = { ...r, skip: ['2026-12-19', '2027-01-02'] };
    expect(nextRodizio(sp('2026-12-06'), s)).toBe('2027-01-16');
  });
  it('isRodizioDay: série, fora da série, antes da âncora e skip', () => {
    expect(isRodizioDay('2026-12-19', r)).toBe(true);
    expect(isRodizioDay('2026-12-12', r)).toBe(false);
    expect(isRodizioDay('2026-11-21', r)).toBe(false);
    expect(isRodizioDay('2026-12-19', { ...r, skip: ['2026-12-19'] })).toBe(false);
  });
});

describe('fuso America/Sao_Paulo', () => {
  it('01:30 UTC de domingo ainda é sábado em São Paulo', () => {
    // 2026-12-06T01:30Z = 2026-12-05 22:30 em SP: rodízio ainda rolando
    expect(nextRodizio(new Date('2026-12-06T01:30:00Z'), r)).toBe('2026-12-05');
  });
  it('02:30 UTC de domingo já passou das 23h de sábado em SP', () => {
    expect(nextRodizio(new Date('2026-12-06T02:30:00Z'), r)).toBe('2026-12-19');
  });
});

describe('brunch (2º domingo)', () => {
  it('secondSunday', () => {
    expect(secondSunday(2026, 12)).toBe('2026-12-13');
    expect(secondSunday(2027, 1)).toBe('2027-01-10');
    expect(secondSunday(2026, 11)).toBe('2026-11-08'); // mês que começa num domingo
    expect(secondSunday(2027, 2)).toBe('2027-02-14');
  });
  it('isBrunchDay', () => {
    expect(isBrunchDay('2026-12-13')).toBe(true);
    expect(isBrunchDay('2026-12-06')).toBe(false);
  });
  it('próximo brunch a partir de hoje (29/11/2026) é 13/12', () => {
    expect(nextBrunch(sp('2026-11-29'), { to: '14:00' })).toBe('2026-12-13');
  });
  it('no dia, antes das 14h, é hoje; depois, vira o mês e o ano', () => {
    expect(nextBrunch(sp('2026-12-13', '13:59'), { to: '14:00' })).toBe('2026-12-13');
    expect(nextBrunch(sp('2026-12-13', '14:00'), { to: '14:00' })).toBe('2027-01-10');
  });
});

describe('menu.json', () => {
  it('rodízio configurado como na especificação', () => {
    expect(menu.rodizio).toMatchObject({ anchor: '2026-12-05', everyDays: 14, price: 96, from: '19:30', to: '23:00' });
    expect(menu.rodizio.menu.massas).toHaveLength(9);
    expect(menu.rodizio.menu.risotos).toHaveLength(5);
    expect(menu.rodizio.menu.aperitivos).toHaveLength(4);
  });
  it('correções da migração aplicadas', () => {
    const text = JSON.stringify(menu);
    expect(text).not.toMatch(/Marguetira|búfula|Couvée/i);
    expect(text).toMatch(/Margherita/);
    expect(text).toMatch(/búfala/);
    expect(text).toMatch(/Cuvée Giuseppe/);
  });
  it('drinks autorais marcados', () => {
    const autorais = menu.sections.flatMap((s) => s.items).filter((i) => i.tags?.includes('autoral')).map((i) => i.name);
    expect(autorais.sort()).toEqual(['Amélie', 'Charlotte', 'Cidró', 'Margot', 'Minerva']);
  });
  it('as quatro abas têm conteúdo', () => {
    for (const m of ['tarde', 'petiscos', 'jantar', 'bar'] as const) {
      expect(menu.sections.some((s) => s.moment === m)).toBe(true);
    }
  });
});

describe('BRUNCH', () => {
  it('bate com o horário do brunch no menu.json', () => {
    expect(BRUNCH).toEqual({ from: menu.brunch.from, to: menu.brunch.to });
  });
});
