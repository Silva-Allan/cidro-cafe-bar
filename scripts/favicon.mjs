// Favicons e ícones do Cidró: "C" em Pinyon Script, creme sobre veludo.
//  - grande (180–512 px): com filete duplo dourado, como a imagem OG
//  - pequeno (16–48 px): sem filete e com a letra reforçada, para ler na aba
// Uso: npm run favicon   → public/favicon.ico, favicon-*.png, apple-touch-icon.png, icon-*.png
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const pinyon = pathToFileURL(resolve('node_modules/@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff2')).href;

const pagina = (pequeno) => `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: 'Pinyon Script'; src: url(${pinyon}); }
  html, body { margin: 0; }
  .i { width: 512px; height: 512px; background: #6B0E16; position: relative; display: grid; place-items: center; overflow: hidden; }
  /* veludo: dobras verticais bem discretas */
  .i::before { content: ''; position: absolute; inset: 0;
    background: repeating-linear-gradient(90deg, rgb(0 0 0 / .10) 0 30px, rgb(255 255 255 / .04) 52px, rgb(0 0 0 / .10) 86px); }
  .f1, .f2 { position: absolute; border: 6px solid #C4A271; }
  .f1 { inset: 26px; } .f2 { inset: 44px; border-width: 3px; }
  .c { position: relative; font-family: 'Pinyon Script'; color: #EFE2CB; line-height: 1;
       font-size: ${pequeno ? 440 : 400}px; transform: translate(${pequeno ? '4px, 30px' : '10px, 26px'});
       ${pequeno ? '-webkit-text-stroke: 16px #EFE2CB; paint-order: stroke fill;' : '-webkit-text-stroke: 4px #EFE2CB;'} }
  /* pequeno: sem as dobras do veludo (a 16 px viram ruído) */
  ${pequeno ? '.i::before { display: none; }' : ''}
</style><div class="i">${pequeno ? '' : '<span class="f1"></span><span class="f2"></span>'}<span class="c">C</span></div>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 512, height: 512 } });
// a página precisa ser um arquivo (file://) para o navegador poder ler a fonte local
const pasta = await mkdtemp(join(tmpdir(), 'cidro-favicon-'));
const render = async (pequeno) => {
  const arq = join(pasta, pequeno ? 'p.html' : 'g.html');
  await writeFile(arq, pagina(pequeno));
  await page.goto(pathToFileURL(arq).href);
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check("400px 'Pinyon Script'"));
  if (!ok) throw new Error('a fonte Pinyon Script não carregou');
  return page.locator('.i').screenshot();
};
const grande = await render(false);
const pequeno = await render(true);
await browser.close();

const png = (src, size) => sharp(src).resize(size, size, { kernel: 'lanczos3' }).png({ compressionLevel: 9 }).toBuffer();
const saidas = [
  ['public/favicon-16.png', pequeno, 16],
  ['public/favicon-32.png', pequeno, 32],
  ['public/favicon-48.png', pequeno, 48],
  ['public/apple-touch-icon.png', grande, 180],
  ['public/icon-192.png', grande, 192],
  ['public/icon-512.png', grande, 512],
];
const buffers = {};
for (const [arq, src, size] of saidas) {
  buffers[size] = await png(src, size);
  await writeFile(arq, buffers[size]);
  console.log('✓', arq);
}

// favicon.ico com PNGs embutidos (16, 32, 48): formato aceito por todos os navegadores atuais
const tamanhos = [16, 32, 48];
const cab = Buffer.alloc(6 + 16 * tamanhos.length);
cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(tamanhos.length, 4);
let deslocamento = cab.length;
tamanhos.forEach((s, i) => {
  const o = 6 + 16 * i;
  cab.writeUInt8(s, o); cab.writeUInt8(s, o + 1); cab.writeUInt8(0, o + 2); cab.writeUInt8(0, o + 3);
  cab.writeUInt16LE(1, o + 4); cab.writeUInt16LE(32, o + 6);
  cab.writeUInt32LE(buffers[s].length, o + 8); cab.writeUInt32LE(deslocamento, o + 12);
  deslocamento += buffers[s].length;
});
await writeFile('public/favicon.ico', Buffer.concat([cab, ...tamanhos.map((s) => buffers[s])]));
console.log('✓ public/favicon.ico (16, 32, 48)');

// SVG: o mesmo desenho pequeno, com o PNG de 48 px embutido (o SVG não carrega a fonte da página)
const b64 = (await png(pequeno, 64)).toString('base64');
await writeFile('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,${b64}"/></svg>\n`);
console.log('✓ public/favicon.svg');
