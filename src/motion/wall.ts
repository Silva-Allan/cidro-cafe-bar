import { gsap } from 'gsap';

/** rotação de origem determinística por índice, entre −12° e 12° */
const rot = (i: number) => ((i * 37) % 25) - 12;

/**
 * Ato 2 (desktop): pin de 150 vh. O texto fica parado; as louças entram de fora
 * da tela e se encaixam na parede. A profundidade (data-depth 0–3) define a
 * distância de origem, a velocidade (ordem de chegada) e a sombra.
 */
export function wallDesktop(): void {
  const section = document.querySelector<HTMLElement>('.ato2');
  const pieces = gsap.utils.toArray<HTMLElement>('.ato2 .louca');
  if (!section || !pieces.length) return;

  const box = section.getBoundingClientRect();
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;

  // sombra pela profundidade (estática: filter não anima em loop)
  for (const el of pieces) {
    const d = Number(el.dataset.depth ?? 0);
    el.style.setProperty('--sombra', `drop-shadow(0 ${3 + d * 4}px ${4 + d * 5}px rgb(70 0 2 / ${0.1 + d * 0.05}))`);
  }

  const tl = gsap.timeline({
    defaults: { ease: 'power2.out' },
    scrollTrigger: { trigger: section, start: 'top top', end: '+=150%', pin: true, scrub: 0.6, anticipatePin: 1 },
  });
  pieces.forEach((el, i) => {
    const d = Number(el.dataset.depth ?? 0);
    const r = el.getBoundingClientRect();
    const dx = r.left + r.width / 2 - cx;
    const dy = r.top + r.height / 2 - cy;
    const far = 1 + (3 - d) * 0.35; // mais fundo = vem de mais longe
    const len = Math.hypot(dx, dy) || 1;
    tl.from(
      el,
      {
        x: (dx / len) * innerWidth * 0.55 * far,
        y: (dy / len) * innerHeight * 0.45 * far,
        rotate: rot(i),
        opacity: 0,
        duration: 1 - d * 0.12, // perto = mais rápido (parallax)
      },
      i * 0.08,
    );
  });
  tl.to({}, { duration: 0.25 }); // respiro no fim do pin, parede montada
}

/** Ato 2 (celular): sem pin; cada peça entra ao aparecer. */
export function wallMobile(): () => void {
  const pieces = document.querySelectorAll<HTMLElement>('.ato2 .louca');
  pieces.forEach((el) => el.setAttribute('data-reveal', ''));
  return observeReveal(pieces);
}

/** IntersectionObserver genérico: marca .is-in e para de observar. */
export function observeReveal(els: Iterable<Element>, margin = '0px 0px -12% 0px'): () => void {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: margin },
  );
  for (const el of els) io.observe(el);
  return () => io.disconnect();
}
