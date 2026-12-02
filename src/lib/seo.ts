import type { Season } from '../data/schema';
import { SITE } from '../data/site';
import { upcomingBrunches, upcomingRodizios } from './reserve';

const DAYS = {
  terSex: ['Tuesday', 'Wednesday', 'Thursday', 'Friday'],
} as const;

/** JSON-LD do restaurante (Restaurant + BarOrPub). */
export function restaurantLd(menuUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': ['Restaurant', 'BarOrPub'],
    '@id': `${SITE.url}/#cidro`,
    name: SITE.name,
    url: SITE.url,
    image: `${SITE.url}/og.png`,
    logo: `${SITE.url}/og.png`,
    telephone: SITE.phone,
    priceRange: SITE.priceRange,
    servesCuisine: SITE.cuisine,
    hasMenu: menuUrl,
    acceptsReservations: true,
    sameAs: [SITE.instagram],
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.address.streetAddress,
      addressLocality: SITE.address.addressLocality,
      addressRegion: SITE.address.addressRegion,
      postalCode: SITE.address.postalCode,
      addressCountry: SITE.address.addressCountry,
    },
    ...(SITE.geo ? { geo: { '@type': 'GeoCoordinates', ...SITE.geo } } : {}),
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS.terSex, opens: '15:00', closes: '23:00' },
      { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '15:00', closes: '18:30' },
    ],
  };
}

/**
 * Eventos (rodízio e brunch) das próximas datas. O HTML é estático: listar várias
 * datas mantém o dado válido entre um build e outro (ver o rebuild semanal no README).
 */
export function eventsLd(season: Season, now = new Date()) {
  const place = { '@id': `${SITE.url}/#cidro` };
  const location = {
    '@type': 'Place',
    name: SITE.name,
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.address.streetAddress,
      addressLocality: SITE.address.addressLocality,
      addressRegion: SITE.address.addressRegion,
      postalCode: SITE.address.postalCode,
      addressCountry: SITE.address.addressCountry,
    },
  };
  const base = {
    '@context': 'https://schema.org',
    '@type': 'FoodEvent',
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location,
    organizer: place,
  };
  const r = season.rodizio;
  const b = season.brunch;
  const rod = upcomingRodizios(now, r, 4).map((d) => ({
    ...base,
    name: 'Rodízio de massas e risotos · Cidró',
    description: 'Sorrentino, ravioli, gnocchi, lasanha e cinco risotos, com aperitivos. Em sábados alternados.',
    startDate: `${d}T${r.from}:00-03:00`,
    endDate: `${d}T${r.to}:00-03:00`,
    offers: { '@type': 'Offer', price: r.price, priceCurrency: 'BRL', availability: 'https://schema.org/InStock', url: `${SITE.url}/#agenda` },
  }));
  const brunch = upcomingBrunches(now, b, 3).map((d) => ({
    ...base,
    name: 'Banquete de brunch · Cidró',
    description: 'Um convite a desacelerar. Buffet compartilhado para toda a família, no 2º domingo de cada mês.',
    startDate: `${d}T${b.from}:00-03:00`,
    endDate: `${d}T${b.to}:00-03:00`,
    ...(b.price
      ? { offers: { '@type': 'Offer', price: b.price, priceCurrency: 'BRL', url: `${SITE.url}/#agenda` } }
      : {}),
  }));
  return [...rod, ...brunch];
}
