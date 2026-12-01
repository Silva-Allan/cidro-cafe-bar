import { z } from 'zod';

/** "HH:MM" em 24h. */
const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'horário HH:MM');
/** "AAAA-MM-DD". */
const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'data AAAA-MM-DD');
/** id estável (fase 2 usa como chave do pedido): kebab-case, sem acento. */
const Slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'kebab-case sem acento');

export const Tag = z.enum(['sem-gluten', 'vegano', 'autoral', 'serve-2']);
export type Tag = z.infer<typeof Tag>;

export const Moment = z.enum(['tarde', 'petiscos', 'jantar', 'bar']);
export type Moment = z.infer<typeof Moment>;

export const Variant = z.object({
  label: z.string().min(1),
  price: z.number().nonnegative(),
});
export type Variant = z.infer<typeof Variant>;

export const Item = z.object({
  id: Slug,
  name: z.string().min(1),
  description: z.string().optional(),
  /** Preço base em reais. Com variantes, é o menor preço (o "a partir de"). */
  price: z.number().nonnegative(),
  variants: z.array(Variant).min(1).optional(),
  tags: z.array(Tag).optional(),
  /** Tipo de copo, para o desenho de traço nos drinks. */
  glass: z.enum(['coupe', 'rocks', 'highball', 'taca', 'flute', 'martini', 'xicara', 'caneca']).optional(),
  /** País de origem (vinhos e destilados). */
  origin: z.string().optional(),
});
export type Item = z.infer<typeof Item>;

export const Section = z.object({
  slug: Slug,
  title: z.string().min(1),
  /** Linha de apoio abaixo do título ("acompanha folhas verdes"). */
  note: z.string().optional(),
  moment: Moment,
  available: z.object({ from: Time, to: Time }).optional(),
  /** Adicionais que valem para a seção inteira (leite vegetal, chantilly). */
  extras: z.array(Variant).optional(),
  items: z.array(Item).min(1),
});
export type Section = z.infer<typeof Section>;

/** Janela de reservas: abre N dias antes do evento, num horário; fecha no início do evento. */
export const Reservas = z.object({
  abreDiasAntes: z.number().int().min(0).max(60),
  abreAs: Time,
});
export type Reservas = z.infer<typeof Reservas>;
const RESERVAS_PADRAO: Reservas = { abreDiasAntes: 7, abreAs: '10:00' };

export const Rodizio = z.object({
  anchor: IsoDate,
  everyDays: z.number().int().positive(),
  price: z.number().positive(),
  from: Time,
  to: Time,
  /** Datas (AAAA-MM-DD) em que o rodízio não acontece. */
  skip: z.array(IsoDate),
  reservas: Reservas.default(RESERVAS_PADRAO),
  menu: z.object({
    massas: z.array(z.string()).min(1),
    risotos: z.array(z.string()).min(1),
    aperitivos: z.array(z.string()).min(1),
  }),
});
export type Rodizio = z.infer<typeof Rodizio>;

export const Brunch = z.object({
  rule: z.literal('second-sunday'),
  from: Time,
  to: Time,
  price: z.number().positive().nullable(),
  reservas: Reservas.default(RESERVAS_PADRAO),
});
export type Brunch = z.infer<typeof Brunch>;

export const Season = z
  .object({
    season: z.string().regex(/^[a-z]+-\d{4}$/),
    sections: z.array(Section).min(1),
    rodizio: Rodizio,
    brunch: Brunch,
  })
  .superRefine((s, ctx) => {
    const seen = new Set<string>();
    for (const sec of s.sections) {
      for (const it of sec.items) {
        if (seen.has(it.id)) ctx.addIssue({ code: 'custom', message: `id de item repetido: ${it.id}` });
        seen.add(it.id);
        if (it.variants && it.price !== Math.min(...it.variants.map((v) => v.price))) {
          ctx.addIssue({ code: 'custom', message: `${it.id}: price deve ser o menor preço das variantes` });
        }
      }
    }
  });
export type Season = z.infer<typeof Season>;
