/** Dados da casa, num lugar só (SEO, rodapé, links). */
export const SITE = {
  name: 'Cidró Café Bar',
  url: 'https://cidrocafebar.com.br', // provisório: mesmo valor de `site` em astro.config.mjs
  phone: '+55-49-98400-0101',
  instagram: 'https://instagram.com/cidrocafebar',
  address: {
    streetAddress: 'R. Borges de Medeiros, 312-E',
    neighborhood: 'Maria Goretti',
    addressLocality: 'Chapecó',
    addressRegion: 'SC',
    postalCode: '89801-350',
    addressCountry: 'BR',
  },
  /** Coordenadas confirmadas pela casa (Google Maps; plus code V9XV+W3). */
  geo: { latitude: -27.100244, longitude: -52.607406 } as { latitude: number; longitude: number } | null,
  cuisine: ['Café', 'Contemporânea', 'Italiana', 'Coquetelaria'],
  priceRange: 'R$ 30–100',
};
