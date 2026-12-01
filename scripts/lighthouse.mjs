// Lighthouse mobile (4G simulado, padrão do Lighthouse) em / e /cardapio.
// Uso: npm run build && npm run lighthouse
// Relatórios em docs/lighthouse/ (HTML + JSON) e resumo contra as metas da especificação (§11).
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';

const PORT = 4333;
const PAGES = [
  { name: 'home', path: '/' },
  { name: 'cardapio', path: '/cardapio' },
];
const RUNS = 3; // mediana de 3 execuções, para reduzir ruído

const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { stdio: 'pipe' });
await new Promise((res) => server.stdout.on('data', (d) => String(d).includes(String(PORT)) && res()));
await mkdir('docs/lighthouse', { recursive: true });

const chrome = await chromeLauncher.launch({
  chromePath: chromium.executablePath(),
  chromeFlags: ['--headless=new', '--no-sandbox'],
});
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const summary = [];
try {
  for (const p of PAGES) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const r = await lighthouse(`http://localhost:${PORT}${p.path}`, {
        port: chrome.port,
        output: ['html', 'json'],
        logLevel: 'error',
        onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
        locale: 'pt-BR',
      });
      runs.push(r);
    }
    const perf = runs.map((r) => r.lhr.categories.performance.score * 100);
    const mid = runs[perf.indexOf(median(perf))];
    const { lhr, report } = mid;
    await writeFile(`docs/lighthouse/${p.name}.html`, report[0]);
    await writeFile(`docs/lighthouse/${p.name}.json`, report[1]);
    const a = lhr.audits;
    summary.push({
      página: p.path,
      performance: Math.round(lhr.categories.performance.score * 100),
      acessibilidade: Math.round(lhr.categories.accessibility.score * 100),
      'boas práticas': Math.round(lhr.categories['best-practices'].score * 100),
      seo: Math.round(lhr.categories.seo.score * 100),
      LCP: a['largest-contentful-paint'].displayValue,
      CLS: a['cumulative-layout-shift'].displayValue,
      TBT: a['total-blocking-time'].displayValue,
      'peso total': `${Math.round(a['total-byte-weight'].numericValue / 1024)} KiB`,
    });
  }
} finally {
  chrome.kill();
  server.kill();
}
console.table(summary);
await writeFile('docs/lighthouse/resumo.json', JSON.stringify(summary, null, 2));
