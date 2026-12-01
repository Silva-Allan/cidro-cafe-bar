/**
 * Imagem Open Graph 1200×630: logo creme sobre veludo, com as dobras da cortina
 * nas laterais e filete duplo dourado. Gerada no build (sharp), sem binário no repo.
 */
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const W = 1200;
const H = 630;

function background(): Buffer {
  const fold = (x: number) =>
    `<rect x="${x}" y="0" width="68" height="${H}" fill="url(#dobra)"/>`;
  const left = Array.from({ length: 3 }, (_, i) => fold(i * 68)).join('');
  const right = Array.from({ length: 3 }, (_, i) => fold(W - (i + 1) * 68)).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <defs>
      <linearGradient id="dobra" x1="0" x2="1">
        <stop offset="0" stop-color="#3a0408"/><stop offset=".32" stop-color="#6B0E16"/>
        <stop offset=".5" stop-color="#8a1a22"/><stop offset=".68" stop-color="#6B0E16"/>
        <stop offset="1" stop-color="#3a0408"/>
      </linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="#1C0809"/>
    ${left}${right}
    <rect x="234" y="44" width="732" height="542" fill="none" stroke="#C4A271" stroke-opacity=".7"/>
    <rect x="244" y="54" width="712" height="522" fill="none" stroke="#C4A271" stroke-opacity=".7"/>
    <text x="600" y="540" text-anchor="middle" font-family="Georgia, serif" font-size="22" letter-spacing="7" fill="#EFE2CB">CHAPECÓ · SC</text>
  </svg>`;
  return Buffer.from(svg);
}

export const GET: APIRoute = async () => {
  const logo = await sharp(await readFile(join(process.cwd(), 'src/assets/logo-cream.png')))
    .resize({ width: 560 })
    .toBuffer();
  const meta = await sharp(logo).metadata();
  const png = await sharp(background())
    .composite([{ input: logo, left: Math.round((W - 560) / 2), top: Math.round((H - (meta.height ?? 336)) / 2) - 30 }])
    .png({ compressionLevel: 9 })
    .toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
