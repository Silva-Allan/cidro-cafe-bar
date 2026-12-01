// Screenshots Playwright em 390, 768 e 1440 px, salvos em docs/screens/.
// Uso: npm run build && npm run screens [-- nome-da-pagina ...]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';

const PORT = 4329;
const BASE = `http://localhost:${PORT}`;
const WIDTHS = [390, 768, 1440];

/** nome → { path, fullPage, el?, noJs?, prep?(page) } */
const ATOS = ['#topo', '#casa', '#peca', '#momentos', '#agenda', '#visite'];
const SHOTS = {
  home: { path: '/', fullPage: true },
  ...Object.fromEntries(ATOS.map((sel, i) => [`home-ato${i + 1}`, { path: '/', el: sel }])),
  'home-reserva': {
    path: '/',
    el: '#topo',
    prep: async (page) => {
      await page.click('#topo [data-reserva-toggle]');
      await page.waitForTimeout(200);
    },
  },
  'home-sem-js': { path: '/', fullPage: true, noJs: true },
  'cardapio-tarde': { path: '/cardapio#tarde', fullPage: true },
  'cardapio-petiscos': { path: '/cardapio#petiscos', fullPage: true },
  'cardapio-jantar': { path: '/cardapio#jantar', fullPage: true },
  'cardapio-bar': { path: '/cardapio#bar', fullPage: true },
  'cardapio-detalhe': {
    path: '/cardapio#bar',
    fullPage: false,
    prep: async (page) => {
      await page.click('#item-drink-cidro [data-open]');
      await page.waitForTimeout(1200);
    },
  },
  'cardapio-busca': {
    path: '/cardapio#tarde',
    fullPage: false,
    prep: async (page) => {
      await page.fill('[data-search]', 'gin');
      await page.waitForTimeout(200);
    },
  },
  'cardapio-sem-js': { path: '/cardapio', fullPage: true, noJs: true },
};

const only = process.argv.slice(2);
const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { stdio: 'pipe' });
await new Promise((res, rej) => {
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && res());
  server.on('exit', (c) => rej(new Error(`preview saiu com ${c}`)));
});

await mkdir('docs/screens', { recursive: true });
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
try {
  for (const [name, cfg] of Object.entries(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    for (const w of WIDTHS) {
      const page = await browser.newPage({
        viewport: { width: w, height: w < 500 ? 844 : 900 },
        javaScriptEnabled: !cfg.noJs,
        timezoneId: 'America/Sao_Paulo',
        // estado final das cenas: sem abertura da cortina, sem pins (as animações têm capturas próprias em docs/screens/motion)
        reducedMotion: 'reduce',
      });
      await page.addInitScript(() => sessionStorage.setItem('cidro-cortina', '1'));
      await page.goto(BASE + cfg.path, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      if (!cfg.noJs && cfg.path === '/') {
        // rola a página inteira para disparar as entradas (IntersectionObserver) e volta ao topo
        await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 60));
          }
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(500);
      }
      if (cfg.prep) await cfg.prep(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (overflow > 0) console.warn(`⚠ ${name} @${w}: vaza ${overflow}px na horizontal`);
      const file = `docs/screens/${name}-${w}.png`;
      if (cfg.el) {
        // rola até o ato e espera a cena assentar (o tema do Ato 4 depende da rolagem)
        await page.locator(cfg.el).scrollIntoViewIfNeeded();
        await page.waitForTimeout(500);
        await page.locator(cfg.el).screenshot({ path: file });
      }
      else await page.screenshot({ path: file, fullPage: cfg.fullPage });
      console.log('✓', file);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.kill();
}
