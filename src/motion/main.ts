/**
 * Entrada do motion da landing. Carregado por import() dinâmico depois da
 * primeira pintura (ver index.astro), nunca no /cardapio.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { MQ } from './tokens';
import { curtainExitDesktop, curtainExitMobile, curtainIntro, curtainReduced, finalCurtain, introDone } from './curtain';
import { dayNightFallback } from './daynight';
import { wallDesktop, wallMobile } from './wall';
import { piece3D, pieceDesktop, pieceMobile } from './piece';
import { loupe, reveals } from './reveal';

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
root.classList.add('js-motion');

// A abertura roda antes de tudo e fora do matchMedia: só acontece uma vez.
const reduceNow = matchMedia(MQ.reduce).matches;
if (!reduceNow) curtainIntro();

const mm = gsap.matchMedia();
// `all` sempre bate: o gsap.matchMedia só roda o bloco quando ALGUMA condição bate,
// e num celular sem reduced motion nem `desktop` nem `reduce` batem.
mm.add({ all: 'all', desktop: MQ.desktop, reduce: MQ.reduce }, (ctx) => {
  const { desktop, reduce } = ctx.conditions as { desktop: boolean; reduce: boolean };
  const cleanups: (() => void)[] = [];

  dayNightFallback(reduce);
  cleanups.push(reveals());
  // a xícara 3D do Ato 3 (carrega perto da vitrine); com reduced motion, fica parada
  cleanups.push(piece3D(reduce));

  if (reduce) {
    // sem cortina, sem pin, sem parallax, sem inclinação; parede já montada
    curtainReduced();
  } else if (desktop) {
    const lenis = new Lenis({ autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    cleanups.push(() => {
      gsap.ticker.remove(raf);
      lenis.destroy();
    });

    // o recolhimento ao rolar parte da cortina aberta: só depois da abertura
    void introDone.then(() => {
      ctx.add(() => curtainExitDesktop());
      ScrollTrigger.refresh();
    });
    wallDesktop();
    cleanups.push(pieceDesktop());
    finalCurtain();
    cleanups.push(loupe());
  } else {
    // celular: rolagem nativa, nenhum pin
    void introDone.then(() => {
      ctx.add(() => curtainExitMobile());
      ScrollTrigger.refresh();
    });
    cleanups.push(wallMobile());
    cleanups.push(pieceMobile());
  }

  ScrollTrigger.refresh();
  return () => cleanups.forEach((f) => f());
});

// fontes e imagens mudam alturas: recalcula os gatilhos quando tudo carregar
document.fonts?.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
