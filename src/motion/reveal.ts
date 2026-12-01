import { observeReveal } from './wall';

/**
 * Atos 4, 5 e 6: entradas simples ao aparecer (y 24 px → 0 e opacidade, --dur-cena),
 * filete dos convites desenhado por clip-path, mapa em fade. CSS faz a animação;
 * aqui só se marca quem entrou.
 */
export function reveals(): () => void {
  const els: Element[] = [];
  document.querySelectorAll('.convite').forEach((el, i) => {
    el.setAttribute('data-reveal', '');
    (el as HTMLElement).style.transitionDelay = `${i * 0.12}s`;
    els.push(el);
  });
  // Ato 4: os três tempos entram em sequência
  document.querySelectorAll('.tempo').forEach((el, i) => {
    el.setAttribute('data-reveal', '');
    (el as HTMLElement).style.transitionDelay = `${i * 0.12}s`;
    els.push(el);
  });
  document.querySelectorAll('.visite-info').forEach((el) => {
    el.setAttribute('data-reveal', '');
    els.push(el);
  });
  document.querySelectorAll('.mapa').forEach((el) => {
    el.setAttribute('data-reveal', 'fade');
    els.push(el);
  });
  return observeReveal(els);
}

/**
 * Lupa de antiquário sobre fotos reais (1,4x, só ponteiro fino).
 * Enquanto o site só tem placeholders, não há .foto e nada acontece.
 */
export function loupe(): () => void {
  const photos = document.querySelectorAll<HTMLImageElement>('img.foto');
  if (!photos.length) return () => {};
  const lens = document.createElement('div');
  lens.className = 'lupa';
  lens.setAttribute('aria-hidden', 'true');
  document.body.append(lens);
  const ZOOM = 1.4;
  const offs: (() => void)[] = [];
  for (const img of photos) {
    const move = (e: PointerEvent) => {
      const r = img.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      lens.style.left = `${e.clientX}px`;
      lens.style.top = `${e.clientY}px`;
      lens.style.backgroundImage = `url("${img.currentSrc}")`;
      lens.style.backgroundSize = `${r.width * ZOOM}px ${r.height * ZOOM}px`;
      lens.style.backgroundPosition = `${px}% ${py}%`;
    };
    const enter = () => lens.classList.add('is-on');
    const leave = () => lens.classList.remove('is-on');
    img.addEventListener('pointermove', move);
    img.addEventListener('pointerenter', enter);
    img.addEventListener('pointerleave', leave);
    offs.push(() => {
      img.removeEventListener('pointermove', move);
      img.removeEventListener('pointerenter', enter);
      img.removeEventListener('pointerleave', leave);
    });
  }
  return () => {
    offs.forEach((f) => f());
    lens.remove();
  };
}
