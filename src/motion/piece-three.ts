/**
 * A peça do Ato 3 em Three.js + glTF. Carregado sob demanda (import dinâmico)
 * pelo piece3D() quando a vitrine se aproxima da tela.
 * Desenha só quando algo muda (render on demand) e para fora da tela.
 */
import {
  ACESFilmicToneMapping,
  Box3,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Mesh,
  type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { PieceRenderer } from './piece';

/** amplitude do giro pela rolagem (o 3D aguenta mais que as camadas, que deformam) */
const TURN_DEG = 25;
/** pose de repouso: a alça sempre à vista, à direita, em todo o giro (−110° a −60°) */
const BASE_Y = MathUtils.degToRad(-85);

export class ThreeRenderer implements PieceRenderer {
  private renderer!: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(28, 1, 0.01, 100);
  private pivot = new Group();
  private target = { rx: 0, ry: 0, turn: 0 };
  private current = { rx: 0, ry: 0, turn: 0 };
  private raf = 0;
  private visible = true;
  private ro?: ResizeObserver;
  private io?: IntersectionObserver;

  private constructor(private host: HTMLElement, private reduce: boolean) {}

  static async create(host: HTMLElement, url: string, opts: { reduce: boolean }): Promise<ThreeRenderer> {
    const r = new ThreeRenderer(host, opts.reduce);
    await r.init(url);
    return r;
  }

  private async init(url: string) {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setClearColor(0x000000, 0);
    this.renderer = renderer;

    // luz da casa: ambiente de estúdio suave (reflexos no ouro e na porcelana)
    // + uma luz principal quente, como a das fotos
    const pmrem = new PMREMGenerator(renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();
    const key = new DirectionalLight(0xffd9a8, 2.4);
    key.position.set(-2.5, 4, 3);
    this.scene.add(key, new HemisphereLight(0xfff1dc, 0x3a0408, 0.6));

    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    model.traverse((o: Object3D) => {
      const m = o as Mesh;
      if (m.isMesh) m.frustumCulled = false;
    });
    // centraliza e normaliza o tamanho (o modelo vem em unidades arbitrárias)
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    const center = box.getCenter(new Vector3());
    model.position.sub(center);
    const s = 1 / Math.max(size.x, size.y, size.z);
    const inner = new Group();
    inner.add(model);
    inner.scale.setScalar(s);
    this.pivot.add(inner);
    this.pivot.rotation.y = BASE_Y;
    this.scene.add(this.pivot);

    this.camera.position.set(0, 0.62, 2.15);
    this.camera.lookAt(0, -0.04, 0);

    const canvas = renderer.domElement;
    canvas.className = 'peca-3d';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Xícara de porcelana com pires, em 3D');
    this.host.append(canvas);
    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.host);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = !!e?.isIntersecting;
      if (this.visible) this.kick();
    });
    this.io.observe(this.host);
    this.kick();
  }

  private resize() {
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.kick();
  }

  /** agenda quadros até a pose alcançar o alvo (suavização ~0,4 s, como o quickTo) */
  private kick() {
    if (this.raf || !this.visible) return;
    const step = () => {
      this.raf = 0;
      const k = this.reduce ? 1 : 0.14;
      let moving = false;
      for (const key of ['rx', 'ry', 'turn'] as const) {
        const d = this.target[key] - this.current[key];
        this.current[key] = Math.abs(d) < 1e-4 ? this.target[key] : this.current[key] + d * k;
        if (this.current[key] !== this.target[key]) moving = true;
      }
      this.pivot.rotation.set(
        MathUtils.degToRad(this.current.rx),
        BASE_Y + MathUtils.degToRad(this.current.ry + this.current.turn * TURN_DEG),
        0,
      );
      this.renderer.render(this.scene, this.camera);
      if (moving && this.visible) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  tilt(x: number, y: number) {
    if (this.reduce) return;
    this.target.ry = MathUtils.clamp(x, -8, 8);
    this.target.rx = MathUtils.clamp(y, -8, 8);
    this.kick();
  }

  turn(t: number) {
    if (this.reduce) return;
    this.target.turn = MathUtils.clamp(t, -1, 1);
    // a luz quente da vitrine (CSS) acompanha o giro
    this.host.closest('[data-vitrine]')?.querySelector<HTMLElement>('[data-luz]')?.style.setProperty('--luz-x', `${50 + t * 20}%`);
    this.kick();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.ro?.disconnect();
    this.io?.disconnect();
    this.renderer.domElement.remove();
    this.scene.traverse((o: Object3D) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        for (const v of Object.values(mat)) if (v && typeof v === 'object' && 'isTexture' in v) (v as { dispose(): void }).dispose();
        mat.dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
