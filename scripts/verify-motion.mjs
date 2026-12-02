// Verifica as regras de motion da especificação (§8) no build de produção.
// Uso: npm run build && node scripts/verify-motion.mjs
import { chromium, devices } from '@playwright/test';
import { servir } from './servidor.mjs';
import { mkdir } from 'node:fs/promises';

const PORT = 4331;
const URL = `http://localhost:${PORT}/`;
const OUT = 'docs/screens/motion';
const server = await servir(PORT);
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
let failures = 0;
const check = (ok, msg) => {
  console.log(`${ok ? '✓' : '✗'} ${msg}`);
  if (!ok) failures++;
};
const state = (page) =>
  page.evaluate(() => ({
    pins: document.querySelectorAll('.pin-spacer').length,
    motion: document.documentElement.classList.contains('js-motion'),
    cortina: document.documentElement.classList.contains('cortina'),
    curtainW: (() => { const r = document.querySelector('.curtain--l')?.getBoundingClientRect(); return r ? Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) : 0; })(),
    vw: innerWidth,
    bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),
  }));

async function scrollTo(page, sel, offset = 0) {
  await page.evaluate(
    ([s, o]) => {
      const el = document.querySelector(s);
      window.scrollTo(0, el.getBoundingClientRect().top + scrollY + o);
    },
    [sel, offset],
  );
  await page.waitForTimeout(900);
}

/* ---------- desktop, primeira visita ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(URL);
  await page.waitForTimeout(150);
  const early = await state(page);
  check(early.cortina && early.curtainW > early.vw * 0.45, `cortina nasce fechada (${Math.round(early.curtainW)}px de ${early.vw})`);
  await page.screenshot({ path: `${OUT}/cortina-fechada-1440.png` });
  await page.waitForTimeout(1900);
  const open = await state(page);
  check(!open.cortina && open.curtainW < 300, `cortina aberta em ≤ ~1,6 s (${Math.round(open.curtainW)}px)`);
  check(open.motion, 'html.js-motion aplicado');
  check(open.pins === 2, `pins no desktop: ${open.pins} (esperado 2: Atos 2 e 3)`);
  await page.screenshot({ path: `${OUT}/cortina-aberta-1440.png` });

  await scrollTo(page, '.ato1', 360);
  await page.screenshot({ path: `${OUT}/cortina-saida-1440.png` });
  await scrollTo(page, '.ato2', 0);
  await page.screenshot({ path: `${OUT}/parede-inicio-1440.png` });
  await scrollTo(page, '.ato2', 0);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/parede-meio-1440.png` });
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/parede-montada-1440.png` });
  await scrollTo(page, '.ato3', 0);
  await page.waitForTimeout(2500);
  check(await page.evaluate(() => !!document.querySelector('.vitrine--3d .peca-3d')), 'desktop: xícara 3D carregou');
  await page.mouse.move(1000, 450);
  await page.mouse.move(1150, 300, { steps: 8 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/peca-1440.png` });

  const before = (await state(page)).bg;
  await scrollTo(page, '#momentos', -200);
  const mid1 = (await state(page)).bg;
  await page.screenshot({ path: `${OUT}/virada-inicio-1440.png` });
  await scrollTo(page, '#momentos', 350);
  const mid2 = (await state(page)).bg;
  await page.screenshot({ path: `${OUT}/virada-meio-1440.png` });
  await scrollTo(page, '#momentos', 900);
  const after = (await state(page)).bg;
  await page.screenshot({ path: `${OUT}/virada-fim-1440.png` });
  console.log(`  --bg: ${before} → ${mid1} → ${mid2} → ${after}`);
  check(new Set([mid1, mid2, after]).size >= 2, 'tema do documento muda ao rolar pelo Ato 4');

  await scrollTo(page, '#agenda', -100);
  await page.waitForTimeout(800);
  const conv = await page.evaluate(() => [...document.querySelectorAll('.convite')].map((c) => c.classList.contains('is-in')));
  check(conv.every(Boolean), 'convites do Ato 5 entraram');
  await page.screenshot({ path: `${OUT}/agenda-1440.png` });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/fim-da-peca-1440.png` });

  // segunda visita na mesma sessão: sem cortina
  await page.goto(URL);
  await page.waitForTimeout(150);
  check(!(await state(page)).cortina, 'segunda visita na sessão: cortina não roda');
  check(errors.length === 0, `sem erros de JS no desktop${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

/* ---------- cardápio: animações da troca de aba ---------- */
{
  // Regressão: as animações de troca de aba ficaram sem rodar (nome de @keyframes errado)
  // e o navegador caía no cruzamento padrão; o estado final parecia certo. Aqui se confere que
  // as animações do projeto estão de fato em execução durante a transição.
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`http://localhost:${PORT}/cardapio#tarde`);
  await page.waitForTimeout(600);
  await page.click('[data-tab=jantar]');
  await page.waitForTimeout(120);
  const nomes = await page.evaluate(() => [...new Set(document.getAnimations().map((a) => a.animationName))]);
  const esperadas = ['sai-cena', 'entra-cena', 'some', 'mascara'];
  const faltando = esperadas.filter((n) => !nomes.includes(n));
  check(faltando.length === 0, `troca de aba usa as animações do projeto${faltando.length ? ' (faltando: ' + faltando.join(', ') + ')' : ''}`);
  await ctx.close();
}

/* ---------- celular ---------- */
{
  const ctx = await browser.newContext({ ...devices['iPhone 13'], browserName: undefined });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(URL);
  await page.waitForTimeout(2200);
  const s = await state(page);
  check(s.pins === 0, `celular sem pin (${s.pins})`);
  // o motion do celular precisa ter rodado de fato (não só "não ter pin")
  const mob = await page.evaluate(() => ({
    parede: document.querySelectorAll('.ato2 .louca[data-reveal]').length,
    giro: !document.querySelector('[data-giro]')?.hidden,
  }));
  check(mob.parede === 4, `celular: parede entra peça a peça (${mob.parede}/4 com entrada)`);
  check(mob.giro, 'celular: botão do giroscópio disponível');
  await page.locator('[data-vitrine]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(3500);
  check(await page.evaluate(() => !!document.querySelector('.vitrine--3d')), 'celular: xícara 3D carregou perto da vitrine');
  await page.screenshot({ path: `${OUT}/abertura-390.png` });
  await scrollTo(page, '.ato2', 200);
  await page.screenshot({ path: `${OUT}/parede-390.png` });
  check(errors.length === 0, `sem erros de JS no celular${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

/* ---------- reduced motion ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(URL);
  await page.waitForTimeout(150);
  const s0 = await state(page);
  check(!s0.cortina && s0.curtainW < 300, 'reduced motion: sem cortina, cena já aberta');
  await page.waitForTimeout(1500);
  const s = await state(page);
  check(s.pins === 0, `reduced motion: nenhum pin (${s.pins})`);
  const transforms = await page.evaluate(() =>
    [...document.querySelectorAll('.ato2 .louca')].map((e) => getComputedStyle(e).transform).filter((t) => t !== 'none').length,
  );
  check(transforms === 0, `reduced motion: parede já montada, sem parallax (${transforms} peças com transform)`);
  await scrollTo(page, '#momentos', 350);
  await page.screenshot({ path: `${OUT}/reduced-virada-1440.png` });
  await ctx.close();
}

/* ---------- sem JS ---------- */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(URL);
  const s = await page.evaluate(() => ({
    w: (() => { const r = document.querySelector('.curtain--l').getBoundingClientRect(); return Math.min(r.right, innerWidth) - Math.max(r.left, 0); })(),
    logo: getComputedStyle(document.querySelector('.logo-palco')).opacity,
  }));
  check(s.w < 300 && s.logo === '1', 'sem JS: cortina aberta e logo visível');
  await ctx.close();
}

await browser.close();
await server.fechar();
console.log(failures ? `\n${failures} falha(s)` : '\nTudo certo.');
process.exit(failures ? 1 : 0);
