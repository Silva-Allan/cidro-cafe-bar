/** Espelho das custom properties de movimento de tokens.css, para o GSAP. */
export const EASE = {
  palco: 'cubic-bezier(0.65, 0, 0.35, 1)',
  entrada: 'cubic-bezier(0.22, 1, 0.36, 1)',
  saida: 'cubic-bezier(0.55, 0, 1, 0.45)',
} as const;

/** em segundos (GSAP) */
export const DUR = {
  micro: 0.2,
  cena: 0.5,
  ato: 1.4,
} as const;

export const COLORS = {
  papel: '#F2E8D5',
  tinta: '#460002',
  noite: '#1C0809',
  creme: '#EFE2CB',
  ouro: '#C4A271',
  ruleTarde: 'rgba(70, 0, 2, 0.4)',
  ruleNoite: 'rgba(196, 162, 113, 0.45)',
} as const;

/** Contextos do gsap.matchMedia (regra 2 da especificação). */
export const MQ = {
  desktop: '(min-width: 900px) and (pointer: fine)',
  reduce: '(prefers-reduced-motion: reduce)',
} as const;
