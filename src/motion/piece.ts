import { gsap } from 'gsap';

/**
 * Contrato do renderizador da peça do Ato 3.
 *  - CssLayersRenderer: 4 camadas em CSS 3D (funciona sem WebGL; é o estado inicial).
 *  - ThreeRenderer (piece-three.ts): o modelo .glb em Three.js, carregado por
 *    IntersectionObserver quando a vitrine se aproxima da tela.
 * Os controles (cursor, giroscópio, rolagem) falam com o PieceHub, que repassa ao
 * renderizador ativo; trocar de um para o outro não perde a pose.
 */
export interface PieceRenderer {
  /** inclinação pelo cursor/giroscópio, em graus (−8…8) */
  tilt(x: number, y: number): void;
  /** giro pela rolagem: progresso de −1 a 1 (cada renderizador escolhe a amplitude) */
  turn(t: number): void;
  destroy(): void;
}

const DEPTH: Record<string, number> = { sombra: -40, pires: -10, corpo: 20, alca: 45 };

export class CssLayersRenderer implements PieceRenderer {
  private qx: gsap.QuickToFunc;
  private qy: gsap.QuickToFunc;
  constructor(
    private body: HTMLElement,
    private turner: HTMLElement,
    private light: HTMLElement | null,
  ) {
    body.style.transformStyle = 'preserve-3d';
    turner.style.transformStyle = 'preserve-3d';
    for (const layer of body.querySelectorAll<HTMLElement>('[data-layer]')) {
      gsap.set(layer, { z: DEPTH[layer.dataset.layer!] ?? 0 });
    }
    this.qx = gsap.quickTo(body, 'rotationX', { duration: 0.4, ease: 'power3.out' });
    this.qy = gsap.quickTo(body, 'rotationY', { duration: 0.4, ease: 'power3.out' });
  }
  tilt(x: number, y: number) {
    this.qy(gsap.utils.clamp(-8, 8, x));
    this.qx(gsap.utils.clamp(-8, 8, -y));
  }
  turn(t: number) {
    gsap.set(this.turner, { rotationY: t * 12 }); // ±12°, como na especificação
    // a luz quente acompanha a rotação: de 30% a 70% na horizontal
    if (this.light) this.light.style.setProperty('--luz-x', `${50 + t * 20}%`);
  }
  destroy() {
    gsap.set([this.body, this.turner], { clearProps: 'transform' });
  }
}

/** Repassa tilt/turn ao renderizador ativo e lembra a última pose para a troca. */
export class PieceHub implements PieceRenderer {
  private active: PieceRenderer | null = null;
  private last = { x: 0, y: 0, t: 0 };
  use(r: PieceRenderer) {
    this.active?.destroy();
    this.active = r;
    r.turn(this.last.t);
    r.tilt(this.last.x, this.last.y);
  }
  tilt(x: number, y: number) {
    this.last.x = x;
    this.last.y = y;
    this.active?.tilt(x, y);
  }
  turn(t: number) {
    this.last.t = t;
    this.active?.turn(t);
  }
  destroy() {
    this.active?.destroy();
    this.active = null;
  }
}

/** Um hub por página: os controles e o carregador 3D compartilham o mesmo. */
export const hub = new PieceHub();

function useCssLayers(): boolean {
  const body = document.querySelector<HTMLElement>('[data-piece-body]');
  const turner = document.querySelector<HTMLElement>('[data-piece]');
  if (!body || !turner) return false;
  if (!document.querySelector('.vitrine--3d')) hub.use(new CssLayersRenderer(body, turner, document.querySelector('[data-luz]')));
  return true;
}

/** Desktop: inclinação pelo cursor + pin de 100 vh girando com a rolagem. */
export function pieceDesktop(): () => void {
  const vitrine = document.querySelector<HTMLElement>('[data-vitrine]');
  if (!useCssLayers() || !vitrine) return () => {};
  const onMove = (e: PointerEvent) => {
    const b = vitrine.getBoundingClientRect();
    const nx = (e.clientX - b.left) / b.width - 0.5;
    const ny = (e.clientY - b.top) / b.height - 0.5;
    hub.tilt(nx * 16, ny * 16);
  };
  const onLeave = () => hub.tilt(0, 0);
  vitrine.addEventListener('pointermove', onMove);
  vitrine.addEventListener('pointerleave', onLeave);

  const proxy = { t: -1 };
  hub.turn(proxy.t);
  gsap.to(proxy, {
    t: 1,
    ease: 'none',
    onUpdate: () => hub.turn(proxy.t),
    scrollTrigger: { trigger: '.ato3', start: 'top top', end: '+=100%', pin: true, scrub: true, anticipatePin: 1 },
  });
  return () => {
    vitrine.removeEventListener('pointermove', onMove);
    vitrine.removeEventListener('pointerleave', onLeave);
    hub.tilt(0, 0);
    hub.turn(0);
  };
}

type IOSOrientation = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };

/** Celular: giroscópio só depois de um toque (permissão no iOS). Sem permissão, a peça fica parada. */
export function pieceMobile(): () => void {
  const btn = document.querySelector<HTMLButtonElement>('[data-giro]');
  if (!useCssLayers() || !btn || !('DeviceOrientationEvent' in window)) return () => {};
  btn.hidden = false;
  const onOrient = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return;
    hub.tilt(e.gamma / 4, (e.beta - 45) / 5);
  };
  const start = async () => {
    const DOE = DeviceOrientationEvent as IOSOrientation;
    try {
      if (typeof DOE.requestPermission === 'function' && (await DOE.requestPermission()) !== 'granted') {
        btn.textContent = 'Sem acesso ao movimento';
        btn.disabled = true;
        return;
      }
      addEventListener('deviceorientation', onOrient);
      btn.hidden = true;
    } catch {
      btn.hidden = true;
    }
  };
  btn.addEventListener('click', start, { once: true });
  return () => {
    removeEventListener('deviceorientation', onOrient);
    btn.hidden = true;
  };
}

/**
 * Carrega o modelo 3D quando a vitrine chega perto da tela (a ~600 px).
 * Sem WebGL, ou se o carregamento falhar, fica a versão em camadas.
 */
export function piece3D(reduce: boolean): () => void {
  const vitrine = document.querySelector<HTMLElement>('[data-vitrine]');
  const url = vitrine?.dataset.modelo;
  if (!vitrine || !url) return () => {};
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return () => {};
  let cancelled = false;
  let renderer: { destroy(): void } | null = null;
  const io = new IntersectionObserver(
    async ([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      try {
        const { ThreeRenderer } = await import('./piece-three');
        if (cancelled) return;
        const r = await ThreeRenderer.create(vitrine.querySelector<HTMLElement>('[data-piece]')!, url, { reduce });
        if (cancelled) return r.destroy();
        vitrine.classList.add('vitrine--3d');
        hub.use(r);
        renderer = r;
      } catch (err) {
        console.warn('[cidró] modelo 3D indisponível; mantendo as camadas.', err);
      }
    },
    { rootMargin: '600px 0px' },
  );
  io.observe(vitrine);
  return () => {
    cancelled = true;
    io.disconnect();
    if (renderer) {
      vitrine.classList.remove('vitrine--3d');
      useCssLayers();
    }
  };
}
