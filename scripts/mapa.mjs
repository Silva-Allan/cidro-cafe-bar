// Mapa estilizado do Ato VI (sépia e vinho, pino desenhado), gerado a partir do OpenStreetMap.
//   npm run mapa              → desenha a partir de scripts/mapa/osm.json (versionado)
//   npm run mapa -- --baixar  → baixa de novo os dados da área (API do OSM) e desenha
// Saída: src/assets/fotos/mapa.webp (2400×1500, bordas transparentes). Dados © colaboradores do OpenStreetMap (ODbL).
import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

/** Posição do pino: coordenadas confirmadas pela casa (Google Maps; plus code V9XV+W3). */
const PINO = { lat: -27.100244, lon: -52.607406, aproximado: false };
const BBOX = { w: -52.6125, s: -27.1045, e: -52.603, n: -27.0955 }; // área baixada
const W = 1200;
const H = 750;
const ESCALA = 1.42; // px por metro (≈ 845 × 528 m visíveis)
const DADOS = 'scripts/mapa/osm.json';
const SAIDA = 'src/assets/fotos/mapa.webp';

const C = {
  papel: '#F1E4C9', papelEscuro: '#E2CFAA', quadra: '#DCC6A0', quadraBorda: '#B8996F',
  sombra: 'rgba(70,0,2,0.16)', ruaFundo: '#F7EEDC', ruaBorda: '#A9875F', verde: '#D9CDA2',
  tinta: '#460002', veludo: '#6B0E16',
};

// ---------- dados ----------
async function baixar() {
  const url = `https://api.openstreetmap.org/api/0.6/map?bbox=${BBOX.w},${BBOX.s},${BBOX.e},${BBOX.n}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'cidro-site-build/1.0 (static site map generator)' } });
  if (!res.ok) throw new Error(`OSM respondeu ${res.status}`);
  const xml = await res.text();
  const nodes = new Map();
  for (const m of xml.matchAll(/<node id="(\d+)"[^>]*?lat="([-\d.]+)" lon="([-\d.]+)"/g)) nodes.set(m[1], [+m[2], +m[3]]);
  const ways = [];
  for (const m of xml.matchAll(/<way id="\d+"[^>]*>([\s\S]*?)<\/way>/g)) {
    const pts = [...m[1].matchAll(/<nd ref="(\d+)"\/>/g)].map((r) => nodes.get(r[1])).filter(Boolean);
    const tags = Object.fromEntries([...m[1].matchAll(/<tag k="([^"]+)" v="([^"]*)"\/>/g)].map((t) => [t[1], t[2]]));
    const keep = tags.highway || tags.building || tags.landuse || tags.leisure || tags.amenity;
    if (keep && pts.length >= 2) {
      const t = {};
      for (const k of ['highway', 'name', 'building', 'landuse', 'leisure', 'amenity']) if (tags[k]) t[k] = tags[k];
      ways.push({ tags: t, pts: pts.map(([a, b]) => [+a.toFixed(6), +b.toFixed(6)]) });
    }
  }
  await mkdir('scripts/mapa', { recursive: true });
  await writeFile(DADOS, JSON.stringify({ fonte: '© colaboradores do OpenStreetMap (ODbL)', baixado: new Date().toISOString().slice(0, 10), bbox: BBOX, ways }));
  console.log(`✓ ${ways.length} vias/áreas salvas em ${DADOS}`);
}

// ---------- projeção ----------
const k = Math.cos((PINO.lat * Math.PI) / 180);
const proj = ([lat, lon]) => [
  W / 2 + (lon - PINO.lon) * 111320 * k * ESCALA,
  H / 2 + (PINO.lat - lat) * 110540 * ESCALA,
];
const f = (n) => n.toFixed(1);
const d = (pts, fechar) => 'M' + pts.map((p) => proj(p).map(f).join(' ')).join('L') + (fechar ? 'Z' : '');

/** "Rua Borges de Medeiros - E" → "R. Borges de Medeiros" */
const rotulo = (n) =>
  n.replace(/\s+-\s+[EDLO]$/, '').replace(/^Rua /, 'R. ').replace(/^Travessa /, 'Tv. ').replace(/^Avenida /, 'Av. ')
    .replace('Marechal Deodoro da Fonseca', 'Mal. Deodoro').replace(/^R\. Marechal /, 'R. Mal. ');

const LARGURA = { primary: 18, secondary: 16, tertiary: 14, tertiary_link: 10, residential: 11, unclassified: 10, living_street: 9, service: 5.5, pedestrian: 6, footway: 1.6, path: 1.4 };

function svg(ways) {
  const areas = ways.filter((w) => !w.tags.highway && (w.tags.leisure || w.tags.landuse === 'grass' || w.tags.amenity === 'school'));
  const predios = ways.filter((w) => w.tags.building);
  const ruas = ways.filter((w) => w.tags.highway && LARGURA[w.tags.highway]);
  const ordem = (w) => LARGURA[w.tags.highway] ?? 0;
  ruas.sort((a, b) => ordem(a) - ordem(b));

  // o OSM picota cada rua em trechos (um por quadra): junta os trechos contíguos de mesmo nome
  const juntos = new Map();
  for (const w of ruas) {
    if (!w.tags.name || ['footway', 'path', 'service'].includes(w.tags.highway)) continue;
    const nome = rotulo(w.tags.name);
    const linhas = juntos.get(nome) ?? [];
    linhas.push([...w.pts]);
    juntos.set(nome, linhas);
  }
  const igual = (a, b) => a[0] === b[0] && a[1] === b[1];
  const linhasUnidas = [];
  for (const [nome, linhas] of juntos) {
    let mudou = true;
    while (mudou) {
      mudou = false;
      for (let a = 0; a < linhas.length && !mudou; a++) for (let b = 0; b < linhas.length && !mudou; b++) {
        if (a === b) continue;
        const A = linhas[a], B = linhas[b];
        let nova = null;
        if (igual(A.at(-1), B[0])) nova = [...A, ...B.slice(1)];
        else if (igual(A.at(-1), B.at(-1))) nova = [...A, ...[...B].reverse().slice(1)];
        else if (igual(A[0], B.at(-1))) nova = [...B, ...A.slice(1)];
        else if (igual(A[0], B[0])) nova = [...[...B].reverse(), ...A.slice(1)];
        if (nova) { linhas.splice(Math.max(a, b), 1); linhas.splice(Math.min(a, b), 1, nova); mudou = true; }
      }
    }
    for (const pts of linhas) linhasUnidas.push({ nome, pts });
  }

  // rótulos: para cada nome, a linha visível mais longa, sempre lida da esquerda para a direita
  const porNome = new Map();
  // adensa (um ponto a cada 8 px) para o recorte na borda do quadro não truncar trechos longos
  const adensar = (pts) => {
    const out = [pts[0]];
    for (let j = 1; j < pts.length; j++) {
      const [a, b] = [pts[j - 1], pts[j]];
      const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8));
      for (let t = 1; t <= n; t++) out.push([a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n]);
    }
    return out;
  };
  for (const w of linhasUnidas) {
    const p = adensar(w.pts.map(proj)).filter(([x, y]) => x > 30 && x < W - 30 && y > 30 && y < H - 50);
    if (p.length < 2) continue;
    let len = 0;
    for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    const nome = w.nome;
    porNome.set(nome, [...(porNome.get(nome) ?? []), { len, p }]);
  }
  // ponto a uma fração do comprimento da polilinha
  const em = (pts, fr) => {
    const seg = [];
    let total = 0;
    for (let j = 1; j < pts.length; j++) { const l = Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); seg.push(l); total += l; }
    let alvo = total * fr;
    for (let j = 0; j < seg.length; j++) {
      if (alvo <= seg[j]) { const t = alvo / seg[j]; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t]; }
      alvo -= seg[j];
    }
    return pts[pts.length - 1];
  };
  // área ocupada pelo pino e pelo letreiro "Cidró Café Bar" (não pode ter nome de rua em cima)
  const ocupado = ([x, y]) => {
    const pinoX = W / 2, pinoY = H / 2;
    const noPino = x > pinoX - 48 && x < pinoX + 48 && y > pinoY - 104 && y < pinoY + 22;
    const noLetreiro = x > pinoX + 28 && x < pinoX + 296 && y > pinoY - 72 && y < pinoY + 8;
    return noPino || noLetreiro;
  };
  // pontos já ocupados por nomes colocados (para nomes não se cruzarem nos cruzamentos)
  const colocados = [];
  const amostras = (pts, fr, nome, len) => {
    const meia = (nome.length * 4.8 + 8) / len;
    const out = [];
    for (let t = fr - meia; t <= fr + meia + 1e-9; t += meia / 8) out.push(t < 0 || t > 1 ? null : em(pts, t));
    return out;
  };
  // o nome inteiro (não só o centro) precisa estar livre: nem pino/letreiro, nem outro nome
  const livre = (pts, fr, nome, len) =>
    amostras(pts, fr, nome, len).every(
      (q) => q && !ocupado(q) && colocados.every((c) => Math.hypot(c[0] - q[0], c[1] - q[1]) > 17),
    );
  const textos = [];
  let i = 0;
  // a rua do café primeiro; depois as demais, das mais longas para as mais curtas
  const prioridade = ([nome, c]) => (nome === 'R. Borges de Medeiros' ? 1e6 : Math.max(...c.map((x) => x.len)));
  for (const [nome, cands] of [...porNome].sort((a, b) => prioridade(b) - prioridade(a))) {
    // tenta cada linha visível do nome (da mais longa para a mais curta) e cada posição nela
    let escolha = null;
    for (const { len, p } of cands.sort((x, y) => y.len - x.len)) {
      if (len < nome.length * 9 + 40) continue;
      const pts = p[0][0] > p[p.length - 1][0] ? [...p].reverse() : p;
      const meio = [0.5, 0.35, 0.65, 0.22, 0.78, 0.12, 0.88].find((fr) => livre(pts, fr, nome, len));
      if (meio !== undefined) { escolha = { pts, meio, len }; break; }
    }
    if (process.env.DEBUG_MAPA) console.log(nome.padEnd(26), escolha ? `em ${escolha.meio}` : 'sem lugar livre', cands.map((c) => `${Math.round(c.len)}px[${Math.round(c.p[0][1])}→${Math.round(c.p.at(-1)[1])}]`).join(' '));
    if (!escolha) continue; // sem lugar livre: melhor sem nome do que nome sob o pino ou sobre outro
    for (const q of amostras(escolha.pts, escolha.meio, nome, escolha.len)) if (q) colocados.push(q);
    const id = `r${i++}`;
    textos.push(`<path id="${id}" d="M${escolha.pts.map((q) => q.map(f).join(' ')).join('L')}" fill="none"/>
      <text class="nome"><textPath href="#${id}" startOffset="${escolha.meio * 100}%" text-anchor="middle">${nome}</textPath></text>`);
  }

  const [px, py] = [W / 2, H / 2];
  const escala100 = 100 * ESCALA;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    <filter id="papel" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="7" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 .27  0 0 0 0 .05  0 0 0 0 .02  0 0 0 .16 0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
    <filter id="borda"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="14"/></filter>
    <radialGradient id="vinheta" cx="50%" cy="50%" r="70%"><stop offset="60%" stop-color="#7a4a40" stop-opacity="0"/><stop offset="100%" stop-color="#7a4a40" stop-opacity=".38"/></radialGradient>
    <pattern id="hachura" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="7" stroke="${C.quadraBorda}" stroke-width=".8" opacity=".6"/></pattern>
    <clipPath id="folha"><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="6" filter="url(#borda)"/></clipPath>
  </defs>
  <style>
    .nome { font-family: 'Cormorant SC'; font-weight: 600; font-size: 15px; letter-spacing: .12em; fill: ${C.tinta};
            paint-order: stroke; stroke: ${C.ruaFundo}; stroke-width: 4px; stroke-linejoin: round; }
    .pino-nome { font-family: 'Pinyon Script'; font-size: 40px; fill: ${C.veludo}; paint-order: stroke; stroke: ${C.papel}; stroke-width: 7px; stroke-linejoin: round; }
    .caps { font-family: 'Cormorant SC'; font-weight: 600; fill: ${C.tinta}; letter-spacing: .2em; }
    .credito { font-family: 'Cormorant Garamond'; font-style: italic; font-size: 13px; fill: ${C.tinta}; opacity: .8; }
  </style>
  <g clip-path="url(#folha)">
    <rect width="${W}" height="${H}" fill="${C.papel}"/>
    ${areas.map((w) => `<path d="${d(w.pts, true)}" fill="${C.verde}"/><path d="${d(w.pts, true)}" fill="url(#hachura)"/>`).join('')}
    <g fill="${C.sombra}" transform="translate(3.5 3.5)">${predios.map((w) => `<path d="${d(w.pts, true)}"/>`).join('')}</g>
    <g fill="${C.quadra}" stroke="${C.quadraBorda}" stroke-width=".7">${predios.map((w) => `<path d="${d(w.pts, true)}"/>`).join('')}</g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      ${ruas.filter((w) => !['footway', 'path'].includes(w.tags.highway)).map((w) => `<path d="${d(w.pts)}" stroke="${C.ruaBorda}" stroke-width="${LARGURA[w.tags.highway] + 2.4}"/>`).join('')}
      ${ruas.map((w) => (['footway', 'path'].includes(w.tags.highway)
        ? `<path d="${d(w.pts)}" stroke="${C.quadraBorda}" stroke-width="${LARGURA[w.tags.highway]}" stroke-dasharray="3 4"/>`
        : `<path d="${d(w.pts)}" stroke="${C.ruaFundo}" stroke-width="${LARGURA[w.tags.highway]}"/>`)).join('')}
    </g>
    ${textos.join('')}
    <rect width="${W}" height="${H}" filter="url(#papel)" fill="#fff"/>
    <rect width="${W}" height="${H}" fill="url(#vinheta)"/>

    <!-- pino desenhado -->
    <g transform="translate(${f(px)} ${f(py)})">
      <ellipse cx="0" cy="2" rx="22" ry="7" fill="rgba(70,0,2,.25)"/>
      <path d="M0 0 C-6 -16 -30 -34 -30 -58 A30 30 0 1 1 30 -58 C30 -34 6 -16 0 0Z" fill="${C.veludo}" stroke="${C.tinta}" stroke-width="2.5"/>
      <circle cx="0" cy="-58" r="11" fill="${C.papel}" stroke="${C.tinta}" stroke-width="2"/>
      <path d="M-22 -78 C-14 -88 -4 -90 6 -88" fill="none" stroke="${C.papel}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
      <text class="pino-nome" x="40" y="-18">Cidró Café Bar</text>
      <path d="M44 -6 C110 2 190 -2 262 -10" fill="none" stroke="${C.veludo}" stroke-width="2" stroke-linecap="round"/>
    </g>

    <!-- rosa dos ventos -->
    <g transform="translate(${W - 78} 84)" stroke="${C.tinta}" stroke-width="1.4" fill="none">
      <circle r="34"/><circle r="28" stroke-width=".8"/>
      <path d="M0 -44 L7 0 L0 44 L-7 0Z" fill="${C.veludo}"/><path d="M-44 0 L0 -6 L44 0 L0 6Z" fill="${C.papel}"/>
      <text class="caps" y="-50" text-anchor="middle" font-size="15" stroke="none">N</text>
    </g>

    <!-- escala -->
    <g transform="translate(46 ${H - 50})">
      <path d="M0 0 H${f(escala100)} M0 -6 V6 M${f(escala100)} -6 V6 M${f(escala100 / 2)} -4 V4" stroke="${C.tinta}" stroke-width="1.6" fill="none"/>
      <text class="caps" x="${f(escala100 / 2)}" y="-12" text-anchor="middle" font-size="13">100 m</text>
    </g>
    <text class="credito" x="${W - 40}" y="${H - 34}" text-anchor="end">© colaboradores do OpenStreetMap</text>
  </g>
  <rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="6" fill="none" stroke="${C.quadraBorda}" stroke-width="2" filter="url(#borda)"/>
</svg>`;
}

// ---------- render ----------
if (process.argv.includes('--baixar') || !existsSync(DADOS)) await baixar();
const { ways } = JSON.parse(await readFile(DADOS, 'utf8'));
const fonte = (p) => pathToFileURL(resolve('node_modules/@fontsource', p)).href;
const html = `<!doctype html><meta charset="utf-8"><style>
  @font-face { font-family: 'Cormorant SC'; font-weight: 600; src: url(${fonte('cormorant-sc/files/cormorant-sc-latin-600-normal.woff2')}); }
  @font-face { font-family: 'Cormorant Garamond'; font-style: italic; src: url(${fonte('cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2')}); }
  @font-face { font-family: 'Pinyon Script'; src: url(${fonte('pinyon-script/files/pinyon-script-latin-400-normal.woff2')}); }
  html, body { margin: 0; background: transparent; }
</style>${svg(ways)}`;
await writeFile('scripts/mapa/mapa.html', html);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(resolve('scripts/mapa/mapa.html')).href);
await page.evaluate(() => document.fonts.ready);
const png = await page.locator('svg').screenshot({ omitBackground: true });
const { default: sharp } = await import('sharp');
await sharp(png).webp({ quality: 90, alphaQuality: 100, effort: 6 }).toFile(SAIDA);
await browser.close();
console.log(`✓ ${SAIDA}${PINO.aproximado ? '  (posição do pino APROXIMADA: confirme em scripts/mapa.mjs)' : ''}`);
