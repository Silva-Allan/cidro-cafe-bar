import { gsap } from 'gsap';
import { DUR, EASE } from './tokens';

/** largura visível da cortina aberta (espelho de --open em Curtain.astro) */
const openWidth = () => Math.min(280, Math.max(36, innerWidth * 0.19 - 20));
/** x de cada cortina para deixar `visible` px à mostra (as cortinas têm 50vw e deslizam) */
const xLeft = (visible: number) => visible - innerWidth / 2;
const xRight = (visible: number) => innerWidth / 2 - visible;

/**
 * O traço do ornamento dourado, do centro para fora.
 * O PNG não foi vetorizado (sem potrace); a especificação prevê a máscara com
 * clip-path como alternativa: aqui ela abre do centro para as pontas.
 */
function drawOrnament(): gsap.core.Tween {
  return gsap.fromTo(
    '.orn-palco',
    { clipPath: 'inset(0 50% 0 50%)' },
    { clipPath: 'inset(0 0% 0 0%)', duration: 0.6, ease: 'power2.out', clearProps: 'clipPath' },
  );
}

/** Resolve quando a abertura termina (ou na hora, se não houver abertura). */
export let introDone: Promise<void> = Promise.resolve();

/**
 * Abertura (primeira visita da sessão). A cortina já nasceu fechada pelo CSS
 * (html.cortina); aqui ela abre, balança e revela logo e ornamento. Total ≤ 1,6 s.
 * Só transform, opacity, filter e clip-path: nada de largura (sem CLS).
 * Pulável com clique, tecla ou rolagem.
 */
export function curtainIntro(): void {
  const root = document.documentElement;
  if (!root.classList.contains('cortina')) return;
  root.classList.add('cortina-js'); // desliga a rede de segurança em CSS

  let done!: () => void;
  introDone = new Promise((r) => (done = r));

  const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
  tl.set('.curtain', { x: 0 })
    .set('.cortina', { '--rc': 0 })
    .to('.curtain--l', { x: () => xLeft(openWidth()), duration: DUR.ato }, 0)
    .to('.curtain--r', { x: () => xRight(openWidth()), duration: DUR.ato }, 0)
    .to('.cortina', { '--rc': 1, duration: DUR.ato }, 0)
    .to(
      '.curtain .fold',
      { skewY: (i: number) => (i % 2 ? 1.5 : -1.5), duration: 0.5, yoyo: true, repeat: 1, stagger: 0.02 },
      0.6,
    )
    .from('.logo-palco', { opacity: 0, filter: 'blur(8px)', duration: 0.6, ease: 'power2.out' }, 0.6)
    .add(drawOrnament(), 1.0);
  // as dobras escalonadas passariam de 1,6 s; comprime a linha do tempo
  if (tl.duration() > 1.6) tl.timeScale(tl.duration() / 1.6);

  const skip = () => tl.progress(1);
  const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
  for (const e of events) addEventListener(e, skip, { once: true, passive: true });
  tl.eventCallback('onComplete', () => {
    for (const e of events) removeEventListener(e, skip);
    gsap.set('.curtain', { clearProps: 'transform' });
    gsap.set('.curtain .fold', { clearProps: 'transform' });
    gsap.set('.cortina', { clearProps: '--rc' });
    root.classList.remove('cortina', 'cortina-js');
    done();
  });
}

const exitTrigger = () => ({ trigger: '.ato1', start: 'top top', end: '+=40%', scrub: true, invalidateOnRefresh: true });

/** Saída do Ato 1 → 2: as cortinas recolhem até virar moldura estreita (desktop). */
export function curtainExitDesktop(): void {
  gsap.to('.curtain--l', { x: () => xLeft(22), ease: 'none', scrollTrigger: exitTrigger() });
  gsap.to('.curtain--r', { x: () => xRight(22), ease: 'none', scrollTrigger: exitTrigger() });
}

/** No celular as cortinas somem para as laterais. */
export function curtainExitMobile(): void {
  gsap.to('.curtain--l', { x: () => xLeft(0), ease: 'none', scrollTrigger: exitTrigger() });
  gsap.to('.curtain--r', { x: () => xRight(0), ease: 'none', scrollTrigger: exitTrigger() });
}

/** Reduced motion: cena já aberta, só um fade de 0,3 s no conteúdo. */
export function curtainReduced(): void {
  gsap.from('.palco', { opacity: 0, duration: 0.3, ease: EASE.entrada, clearProps: 'opacity' });
}

/** Fim da peça: as cortinas fecham até 10% nas laterais ao chegar ao rodapé (desktop). */
export function finalCurtain(): void {
  const [l, r] = gsap.utils.toArray<HTMLElement>('.cortina-final span');
  if (!l || !r) return;
  const st = () => ({ trigger: '.rodape', start: 'top bottom', end: 'bottom bottom', scrub: true });
  gsap.to(l, { xPercent: 0, x: 0, ease: 'none', scrollTrigger: st() });
  gsap.to(r, { xPercent: 0, x: 0, ease: 'none', scrollTrigger: st() });
}
