// Tratamento das fotos da casa (especificação §9): tons quentes, preto puxado para o
// vinho, grão e vinheta.
//  - Cenas (Ato 4): recorte retangular de src/assets/fotos/originais/ → src/assets/fotos/<nome>.jpg
//  - Peças da parede (Ato 2): PNGs com fundo removido em src/assets/fotos/recortes/
//    → src/assets/fotos/parede-<nome>.png (mesmo tratamento, sem vinheta, transparência preservada)
// Uso: npm run fotos   (rode de novo sempre que trocar um original ou um recorte)
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const IN = 'src/assets/fotos/originais';
const RECORTES = 'src/assets/fotos/recortes';
const OUT = 'src/assets/fotos';

/**
 * Cenas: [esquerda, topo, largura, altura] em px do original.
 * Origem atual: prints do Instagram da casa (~650×860), provisórias até as fotos profissionais.
 */
const CENAS = [
  { nome: 'tempo-tarde', src: 'insta-creme-brulee-cha', box: [0, 140, 640, 480] },
  // a taça é mais alta que o quadro 4:3: priorizo a borda e a guarnição; o pé corta um pouco
  { nome: 'tempo-jantar', src: 'insta-spritz-candelabro', box: [0, 236, 634, 475] },
  // idem: a borda da coupe e a rosa inteiras, a bailarina no canto
  { nome: 'tempo-bar', src: 'insta-coupe-bailarina', box: [0, 112, 693, 520] },
];

/**
 * Peças recortadas (fundo removido). Os PNGs em recortes/ foram feitos com um removedor
 * de fundo local a partir dos originais; qualquer ferramenta serve (remove.bg, Photoshop,
 * "Remover fundo" do Canva/iPhone): o importante é o PNG com transparência.
 */
const PECAS = ['xicara-floral', 'bailarina', 'prato-pintado', 'taca-coupe', 'busto', 'colher-prata', 'talheres', 'taca-vinho'];

/** PRNG determinístico (mulberry32): o grão sai igual a cada execução. */
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Grão: cinza médio (neutro no overlay) ± ruído gaussiano. */
function grain(w, h, amount, seed) {
  const r = rng(seed);
  const px = Buffer.alloc(w * h);
  for (let i = 0; i < px.length; i++) {
    const g = Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r()); // Box-Muller
    px[i] = Math.max(0, Math.min(255, Math.round(128 + g * amount)));
  }
  return sharp(px, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer();
}

/** Vinheta: bordas levemente aquecidas e escurecidas (multiply), sem pesar a foto. */
function vignette(w, h) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><radialGradient id="v" cx="50%" cy="50%" r="72%">
      <stop offset="62%" stop-color="#fff"/><stop offset="100%" stop-color="#b58d7e"/>
    </radialGradient></defs>
    <rect width="100%" height="100%" fill="url(#v)"/></svg>`);
}

/** Tons da casa: saturação um pouco menor; preto → vinho (18,5,7); branco esquenta (azul cai). */
const tons = (img) => img.modulate({ saturation: 0.9 }).linear([0.93, 0.97, 0.9], [18, 5, 7]);

const seed = (s) => [...s].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;

await mkdir(OUT, { recursive: true });

for (const f of CENAS) {
  const img = sharp(`${IN}/${f.src}.png`);
  const m = await img.metadata();
  const [l, t] = f.box;
  const w = Math.min(f.box[2], m.width - l);
  const h = Math.min(f.box[3], m.height - t);
  const recorte = await img.extract({ left: l, top: t, width: w, height: h }).removeAlpha().sharpen({ sigma: 0.6, m1: 0.5, m2: 1 }).png().toBuffer();
  const base = await tons(sharp(recorte).modulate({ brightness: 1.03 })).toBuffer();
  await sharp(base)
    .composite([
      { input: vignette(w, h), blend: 'multiply' },
      { input: await grain(w, h, 5, seed(f.nome)), blend: 'overlay' },
    ])
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(`${OUT}/${f.nome}.jpg`);
  console.log(`✓ ${f.nome}.jpg (${w}×${h})`);
}

for (const nome of PECAS) {
  const src = sharp(`${RECORTES}/${nome}.png`).ensureAlpha();
  const { width: w, height: h } = await src.metadata();
  // Contorno: limpa o resíduo quase transparente que a remoção de fundo deixa em volta.
  const alpha = await src.clone().extractChannel('alpha').raw().toBuffer();
  for (let i = 0; i < alpha.length; i++) if (alpha[i] < 40) alpha[i] = 0;
  if (nome === 'bailarina') {
    // a figura encosta na borda esquerda da foto original: some com a quina reta do corte
    for (let y = 0; y < h; y++) for (let x = 0; x < 5; x++) alpha[y * w + x] = 0;
  }
  // Cor: tons da casa. Sem grão: em peça pequena e solta ele vira sujeira.
  // (sem nitidez artificial: ela puxa a cor do fundo antigo para dentro do contorno)
  const nitida = await src.clone().removeAlpha().png().toBuffer();
  const rgb = await tons(sharp(nitida))
    .toColourspace('srgb')
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (rgb.info.channels !== 3) throw new Error(`${nome}: esperava 3 canais, veio ${rgb.info.channels}`);
  const px = rgb.data;
  if (nome === 'busto') {
    // reflexo amarelo da luminária na lateral do busto: volta ao cinza do gesso
    for (let i = 0; i < px.length; i += 3) {
      const x = (i / 3) % w;
      const r = px[i], g = px[i + 1], b = px[i + 2];
      // amarelado (do creme ao âmbar) e só na lateral esquerda, onde bate a luminária
      if (x < w * 0.35 && r > 130 && (r + g) / 2 - b > 55) {
        const l = Math.round(0.3 * r + 0.59 * g + 0.11 * b);
        px[i] = l; px[i + 1] = l - 2; px[i + 2] = l - 6;
      }
    }
  }
  // Borda sem halo: nos pixels semitransparentes, a cor do fundo antigo é trocada pela
  // média da própria peça ao redor (blur com alfa pré-multiplicado). A forma fica intacta.
  const rgba = await sharp(px, { raw: { width: w, height: h, channels: 3 } })
    .joinChannel(alpha, { raw: { width: w, height: h, channels: 1 } })
    .raw()
    .toBuffer();
  const media = await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).blur(2.5).raw().toBuffer();
  for (let p = 0; p < w * h; p++) {
    const a = alpha[p];
    if (a > 0 && a < 235) {
      const k = 1 - a / 235; // quanto mais transparente, mais da cor da peça
      for (let c = 0; c < 3; c++) rgba[p * 4 + c] = Math.round(rgba[p * 4 + c] * (1 - k) + media[p * 4 + c] * k);
    }
  }
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toBuffer()
    .then((buf) => sharp(buf).trim({ threshold: 0 }).png({ compressionLevel: 9 }).toFile(`${OUT}/parede-${nome}.png`));
  console.log(`✓ parede-${nome}.png (${w}×${h})`);
}
