import { gsap } from 'gsap';
import { COLORS } from './tokens';

/**
 * Ato 4 · papel → noite. O caminho principal é CSS scroll-driven (styles/motion.css).
 * Isto só roda onde `animation-timeline: view()` não existe (ex.: Firefox hoje).
 */
export function dayNightFallback(reduce: boolean): void {
  if (CSS.supports('animation-timeline: view()')) return;
  const root = document.documentElement;
  root.classList.add('tema-js');
  const tarde = { '--bg': COLORS.papel, '--fg': COLORS.tinta, '--acc': COLORS.tinta, '--rule': COLORS.ruleTarde, '--ouro-on': 0 };
  const noite = { '--bg': COLORS.noite, '--fg': COLORS.creme, '--acc': COLORS.ouro, '--rule': COLORS.ruleNoite, '--ouro-on': 1 };
  const trigger = { trigger: '#momentos', start: 'top 60%', end: '+=80%' };

  if (reduce) {
    // troca direta no meio do trecho
    gsap.set(root, tarde);
    gsap.to(root, {
      duration: 0,
      ...noite,
      scrollTrigger: { ...trigger, start: 'top 20%', toggleActions: 'play none none reverse' },
    });
    return;
  }
  // mesma curva do CSS: fundo contínuo por um sépia quente; o texto esmaece, troca de
  // tinta quase invisível (50%) e reaparece
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { ...trigger, scrub: true } });
  tl.set(root, { ...tarde, '--tinta-op': 1 })
    .to(root, { '--bg': '#E8D6BB', duration: 0.34 }, 0)
    .to(root, { '--bg': '#8A4A36', duration: 0.16 }, 0.34)
    .to(root, { '--bg': '#3A1410', duration: 0.16 }, 0.5)
    .to(root, { '--bg': COLORS.noite, duration: 0.34 }, 0.66)
    .to(root, { '--tinta-op': 0.06, duration: 0.12 }, 0.38)
    .set(root, { '--fg': COLORS.creme, '--acc': COLORS.ouro, '--rule': COLORS.ruleNoite }, 0.5)
    .to(root, { '--tinta-op': 1, duration: 0.12 }, 0.5)
    .to(root, { '--ouro-on': 1, duration: 0.34 }, 0.66);
}
