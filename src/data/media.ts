/**
 * Fotos do site, num lugar só. Enquanto `src` for undefined, o site mostra o
 * <Placeholder> com o `label`. As fotos tratadas saem de `npm run fotos`
 * (scripts/fotos.mjs: recorte + tons quentes, preto vinho, grão, vinheta) e o
 * build gera AVIF/WebP em vários tamanhos.
 *
 * Origem atual: prints do Instagram da casa (prévia). Trocar pelas fotos
 * profissionais quando chegarem: novo original em src/assets/fotos/originais/,
 * recorte em scripts/fotos.mjs, `npm run fotos`.
 */
import type { ImageMetadata } from 'astro';
import prato from '../assets/fotos/parede-prato-pintado.png';
import coupe from '../assets/fotos/parede-taca-coupe.png';
import busto from '../assets/fotos/parede-busto.png';
import tacaVinho from '../assets/fotos/parede-taca-vinho.png';
import tempoTarde from '../assets/fotos/tempo-tarde.jpg';
import tempoJantar from '../assets/fotos/tempo-jantar.jpg';
import tempoBar from '../assets/fotos/tempo-bar.jpg';
import mapa from '../assets/fotos/mapa.webp';

export type Shape = 'oval' | 'arch' | 'circle' | 'rect';

export interface Media {
  label: string;
  alt: string;
  shape: Shape;
  src?: ImageMetadata;
  /** peça recortada (PNG com fundo transparente): aparece solta, sem moldura */
  cutout?: boolean;
}

/**
 * Ato 2 · a parede: peças de época que aparecem nas fotos da casa, recortadas
 * (fundo removido) para ficarem soltas na parede, ao redor do texto.
 * `depth` 0 (fundo) a 3 (perto) guia o parallax.
 * Ficaram só as peças nítidas o bastante nos prints do Instagram (~650 px): xícara,
 * bailarina, colher e talheres saíam pequenos ou fora de foco. Com fotos profissionais,
 * dá para voltar a ter mais peças (novo recorte em src/assets/fotos/recortes/ + `npm run fotos`).
 */
export const WALL: (Media & { depth: 0 | 1 | 2 | 3 })[] = [
  { label: 'Busto de Davi', alt: 'Busto branco de Davi', shape: 'arch', depth: 2, src: busto, cutout: true },
  { label: 'Taça de vinho', alt: 'Taça de vinho com drink gelado', shape: 'arch', depth: 0, src: tacaVinho, cutout: true },
  { label: 'Prato pintado à mão', alt: 'Prato de louça antiga com borda amarela e flores pintadas', shape: 'circle', depth: 3, src: prato, cutout: true },
  { label: 'Taça coupe', alt: 'Taça coupe de cristal com coquetel rosado e uma rosa', shape: 'arch', depth: 1, src: coupe, cutout: true },
];

/** Ato 3 · a peça emblemática, em 4 camadas empilhadas (de trás para a frente). */
export const PIECE = {
  label: 'A peça mais emblemática da casa, de frente, fundo limpo. Recortada em camadas (sombra, pires, corpo, alça) para o efeito 3D.',
  alt: 'A xícara mais emblemática do Cidró',
  layers: {
    sombra: undefined as ImageMetadata | undefined,
    pires: undefined as ImageMetadata | undefined,
    corpo: undefined as ImageMetadata | undefined,
    alca: undefined as ImageMetadata | undefined,
  },
};

/** Ato 4 · os três tempos. */
export const MOMENT_PHOTOS: Record<'tarde' | 'jantar' | 'bar', Media> = {
  tarde: {
    label: 'Mesa da tarde: chá na xícara floral e crème brûlée',
    alt: 'Crème brûlée com frutas vermelhas e chá numa xícara floral, ao lado de uma bailarina de porcelana',
    shape: 'rect',
    src: tempoTarde,
  },
  jantar: {
    label: 'Taça à luz do candelabro',
    alt: 'Taça de vinho com drink gelado sobre mármore, à luz quente de um candelabro dourado',
    shape: 'rect',
    src: tempoJantar,
  },
  bar: {
    label: 'Coquetel na taça coupe',
    alt: 'Coquetel rosado na taça coupe com uma rosa, sobre livro vinho, ao lado de uma bailarina de porcelana',
    shape: 'rect',
    src: tempoBar,
  },
};

/**
 * Ato 6 · mapa estático estilizado (sépia e vinho, pino desenhado), gerado por
 * `npm run mapa` a partir do OpenStreetMap. Dados © colaboradores do OpenStreetMap (ODbL).
 */
export const MAP: Media = {
  label: 'Mapa do entorno do Cidró',
  alt: 'Mapa ilustrado do entorno do Cidró Café Bar, na R. Borges de Medeiros, entre a R. Pará e a R. Barão do Rio Branco, no bairro Maria Goretti, em Chapecó',
  shape: 'rect',
  src: mapa,
};
