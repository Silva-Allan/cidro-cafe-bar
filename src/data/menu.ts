import raw from './menu.json';
import { Season, type Moment, type Section, type Tag } from './schema';

/** Cardápio validado. Um JSON inválido derruba o build com a mensagem do Zod. */
export const menu: Season = Season.parse(raw);

export interface MomentInfo {
  slug: Moment;
  label: string;
  theme: 'papel' | 'noite';
  /** linha em versalete abaixo do título */
  when: string;
}

export const MOMENTS: MomentInfo[] = [
  { slug: 'tarde', label: 'Tarde', theme: 'papel', when: 'Terça a sábado · a partir das 15h' },
  { slug: 'petiscos', label: 'Petiscos', theme: 'papel', when: 'Para compartilhar, à tarde e à noite' },
  { slug: 'jantar', label: 'Jantar', theme: 'noite', when: 'Terça a sexta · das 19h às 22h30' },
  { slug: 'bar', label: 'Bar', theme: 'noite', when: 'Terça a sábado · até as 23h' },
];

/**
 * Estilo de cada seção, como no cardápio impresso: pratos centralizados (nome, descrição,
 * preço embaixo); bebidas em lista (nome · pontilhado · preço).
 */
const SECOES_PRATO = new Set(['toasts', 'saladas', 'sandubas', 'crepes', 'doces', 'para-compartilhar', 'pratos']);
export function estiloDaSecao(slug: string): 'prato' | 'lista' {
  return SECOES_PRATO.has(slug) ? 'prato' : 'lista';
}

export const TAG_LABEL: Record<Tag, string> = {
  'sem-gluten': 'sem glúten',
  vegano: 'vegano',
  autoral: 'autoral',
  'serve-2': 'serve 2',
};

/** Texto de busca: sem acento, minúsculo. O mesmo normalizador roda no navegador. */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function sectionsOf(moment: Moment): Section[] {
  return menu.sections.filter((s) => s.moment === moment);
}
