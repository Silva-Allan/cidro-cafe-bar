// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://cidrocafebar.com.br',
  output: 'static',
  trailingSlash: 'never',
  // CSS embutido no HTML: nenhuma requisição bloqueando a primeira pintura (4G do QR da mesa)
  build: { format: 'file', inlineStylesheets: 'always' },
  vite: {
    // O motion entra por import() dinâmico; sem isto, no `astro dev` o Vite descobre o GSAP
    // tarde, reotimiza as dependências e o módulo de animação falha ("Outdated Optimize Dep").
    optimizeDeps: { include: ['gsap', 'gsap/ScrollTrigger', 'lenis'] },
  },
});
