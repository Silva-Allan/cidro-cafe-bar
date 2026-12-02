// Servidor estático mínimo para os scripts de verificação (screens, motion, lighthouse, pdf).
// Serve dist/ como o Cloudflare Pages: "/cardapio" → cardapio.html, "/" → index.html, texto comprimido.
// Substitui o `astro preview`, que no Astro 7 virou um serviço único em segundo plano.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { brotliCompressSync, gzipSync } from 'node:zlib';

const RAIZ = resolve('dist');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.pdf': 'application/pdf',
};

async function arquivo(caminho) {
  const limpo = normalize(decodeURIComponent(caminho.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
  const candidatos = limpo.endsWith('/') ? [join(limpo, 'index.html')] : [limpo, `${limpo}.html`, join(limpo, 'index.html')];
  for (const c of candidatos) {
    const p = join(RAIZ, c);
    if (!p.startsWith(RAIZ)) continue; // nada fora de dist/
    try {
      if ((await stat(p)).isFile()) return p;
    } catch {}
  }
  return null;
}

/** Sobe o servidor e devolve { url, fechar() }. */
export async function servir(porta) {
  const server = createServer(async (req, res) => {
    const p = await arquivo(req.url ?? '/');
    if (!p) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('404');
    }
    const tipo = TIPOS[extname(p)] ?? 'application/octet-stream';
    let corpo = await readFile(p);
    const cab = { 'Content-Type': tipo, Vary: 'Accept-Encoding' };
    // comprime texto como o Cloudflare (brotli, senão gzip): as medições ficam fiéis à produção
    const aceita = String(req.headers['accept-encoding'] ?? '');
    if (/^(text\/|application\/(json|manifest|xml)|image\/svg|text\/javascript)/.test(tipo)) {
      if (aceita.includes('br')) { corpo = brotliCompressSync(corpo); cab['Content-Encoding'] = 'br'; }
      else if (aceita.includes('gzip')) { corpo = gzipSync(corpo); cab['Content-Encoding'] = 'gzip'; }
    }
    res.writeHead(200, cab);
    res.end(corpo);
  });
  await new Promise((ok) => server.listen(porta, ok)); // IPv4 e IPv6
  return { url: `http://localhost:${porta}`, fechar: () => new Promise((ok) => server.close(ok)) };
}
