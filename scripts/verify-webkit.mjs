// Verificação no WebKit (motor do Safari): desktop e iPhone.
// O Playwright só instala o WebKit em Ubuntu/Debian; em outros sistemas, rode no contêiner oficial:
//   npm run build && npm run verify:webkit
// (o script npm usa podman/docker com mcr.microsoft.com/playwright, na mesma versão do @playwright/test)
import { webkit, devices } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { servir } from './servidor.mjs';

const OUT = 'docs/screens/webkit';
await mkdir(OUT, { recursive: true });
const srv = await servir(4350);
const browser = await webkit.launch();
console.log(`WebKit ${browser.version()}`);
let falhas = 0;
const check = (ok, msg) => {
  console.log(`${ok ? '✓' : '✗'} ${msg}`);
  if (!ok) falhas++;
};

for (const [nome, ctxOpts] of [
  ['safari-desktop', { viewport: { width: 1440, height: 900 } }],
  ['iphone', { ...devices['iPhone 13'] }],
]) {
  console.log(`\n== ${nome}`);
  const ctx = await browser.newContext(ctxOpts);
  const page = await ctx.newPage();
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));

  // ---------- landing ----------
  await page.goto(`${srv.url}/`);
  await page.waitForTimeout(250);
  const cedo = await page.evaluate(() => document.documentElement.classList.contains('cortina'));
  check(cedo, 'cortina nasce fechada na primeira visita');
  // espera a cortina abrir (até 8 s): no contêiner, a renderização por software atrasa quadros
  // e o GSAP desacelera a abertura de propósito; num aparelho real ela leva 1,6 s
  await page.waitForFunction(() => !document.documentElement.classList.contains('cortina'), null, { timeout: 8000 }).catch(() => {});
  const s = await page.evaluate(() => ({
    motion: document.documentElement.classList.contains('js-motion'),
    cortina: document.documentElement.classList.contains('cortina'),
    sd: CSS.supports('animation-timeline: view()'),
    vt: 'startViewTransition' in document,
  }));
  check(s.motion, 'motion carregou (html.js-motion)');
  check(!s.cortina, 'cortina abriu');
  console.log(`  suporte: animation-timeline=${s.sd} · View Transitions=${s.vt}`);
  await page.screenshot({ path: `${OUT}/${nome}-abertura.png` });

  // Ato IV: o tema do documento muda ao rolar (CSS scroll-driven ou o fallback em JS)
  const top = await page.evaluate(() => document.querySelector('#momentos').getBoundingClientRect().top + scrollY);
  const bgs = [];
  for (const dy of [-500, -150, 300, 900]) {
    await page.evaluate((y) => window.scrollTo(0, y), top + dy);
    await page.waitForTimeout(700);
    bgs.push(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()));
  }
  console.log(`  --bg: ${bgs.join(' → ')}`);
  check(new Set(bgs).size >= 2, 'virada de cor do Ato IV acontece');
  await page.screenshot({ path: `${OUT}/${nome}-ato4.png` });

  // Ato III: a xícara 3D (WebGL) carrega perto da vitrine
  await page.locator('[data-vitrine]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(4000);
  const tem3d = await page.evaluate(() => !!document.querySelector('.vitrine--3d .peca-3d'));
  const webgl2 = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  check(tem3d || !webgl2, `xícara 3D ${tem3d ? 'carregou' : webgl2 ? 'NÃO carregou' : 'sem WebGL2 aqui: fica o desenho em camadas'}`);
  await page.locator('[data-vitrine]').screenshot({ path: `${OUT}/${nome}-xicara.png` });

  // Ato V: contagem e convites
  await page.locator('#agenda').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  const conv = await page.evaluate(() => [...document.querySelectorAll('[data-convite]')].map((c) => c.dataset.estado));
  check(conv.length === 2 && conv.every(Boolean), `contagem dos convites ativa (${conv.join(', ')})`);
  await page.locator('#agenda').screenshot({ path: `${OUT}/${nome}-agenda.png` });

  // ---------- cardápio ----------
  await page.goto(`${srv.url}/cardapio#bar`);
  await page.waitForTimeout(800);
  const c = await page.evaluate(() => ({ m: document.documentElement.dataset.moment, y: scrollY, folhas: document.querySelectorAll('.folha').length }));
  check(c.m === 'bar' && c.y === 0, `#bar abre a aba Bar no topo (momento=${c.m}, y=${c.y})`);
  await page.click('[data-tab=tarde]');
  // a aba clicada se destaca na hora; o conteúdo troca depois da View Transition fotografar
  // a tela (sem placa de vídeo, como no CI, isso pode passar de 1 s): espera até 5 s
  const destaque = await page.evaluate(() => document.querySelector('[data-tab=tarde]').getAttribute('aria-current'));
  check(destaque === 'true', 'aba clicada se destaca na hora');
  const trocou = await page
    .waitForFunction(() => document.documentElement.dataset.moment === 'tarde', null, { timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  check(trocou, 'troca de aba');
  await page.fill('[data-search]', 'brulee');
  await page.waitForTimeout(200);
  const achou = await page.evaluate(() => [...document.querySelectorAll('[data-panel=tarde] [data-item]')].filter((e) => !e.hidden).map((e) => e.dataset.item));
  check(achou.includes('creme-brulee'), `busca sem acento acha "Crème brûlée" (${achou.join(',')})`);
  await page.fill('[data-search]', '');
  await page.click('#item-creme-brulee [data-open]');
  // o detalhe também abre por View Transition: espera o estado (até 5 s), não um tempo fixo
  const abriu = await page
    .waitForFunction(() => document.querySelector('dialog').open, null, { timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  check(abriu, 'detalhe do item abre');
  await page.waitForTimeout(600); // deixa a animação de entrada terminar antes da captura
  await page.screenshot({ path: `${OUT}/${nome}-cardapio-detalhe.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(400);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${nome}-cardapio.png` });

  check(erros.length === 0, `sem erros de JS${erros.length ? ': ' + erros.slice(0, 3).join(' | ') : ''}`);
  await ctx.close();
}

await browser.close();
await srv.fechar();
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo no WebKit.');
process.exit(falhas ? 1 : 0);
