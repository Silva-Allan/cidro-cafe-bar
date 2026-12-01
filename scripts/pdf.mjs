// Gera o PDF do cardápio da estação a partir de /cardapio/print (A5).
// Uso: npm run build && npm run pdf
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';

const PORT = 4332;
const { season } = JSON.parse(await readFile('src/data/menu.json', 'utf8'));
const out = `docs/cardapio-${season}.pdf`;

const server = spawn('npx', ['astro', 'preview', '--port', String(PORT)], { stdio: 'pipe' });
await new Promise((res) => server.stdout.on('data', (d) => String(d).includes(String(PORT)) && res()));
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${PORT}/cardapio/print`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: out, format: 'A5', printBackground: true, preferCSSPageSize: true });
  console.log('✓', out);
} finally {
  await browser.close();
  server.kill();
}
