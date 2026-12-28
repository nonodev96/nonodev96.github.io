import * as THREE from 'three';

/** Lo que el bucle necesita saber de cada escena. */
export interface Drawable {
  readonly scene: THREE.Scene;
  readonly camera: THREE.Camera;
  readonly width: number;
  readonly height: number;
  /** Lienzo 2D del post en el que se copia la imagen. */
  readonly output: CanvasRenderingContext2D | null;
  /** Avanza las animaciones; devuelve true si hay que volver a pintar. */
  advance(dt: number, time: number): boolean;
  /** Pide que se vuelva a pintar. */
  invalidate(): void;
  /** Se llama después de pintar, o en lugar de pintar si no hay WebGL. */
  painted(webgl: boolean): void;
}

/** Densidades de píxel, de más a menos nítida. */
const DENSITIES = [2, 1.5, 1.25, 1];
/** Por encima de esta media de milisegundos por fotograma, se baja un escalón. */
const SLOW_FRAME = 24;
const SAMPLE = 40;
/** Segundos que puede avanzar una animación de un salto. */
const MAX_STEP = 0.1;

/**
 * Un único contexto WebGL y un único requestAnimationFrame para todas las
 * escenas de la página. Cada escena se pinta en un lienzo oculto y se copia al
 * suyo, así los shaders se compilan una sola vez y no se agotan los contextos
 * del navegador. El bucle se detiene cuando ninguna escena visible cambia.
 */
class RenderLoop {
  private readonly scenes = new Set<Drawable>();
  private readonly active = new Set<Drawable>();
  private renderer: THREE.WebGLRenderer | null = null;
  private failed = false;
  private raf = 0;
  private last = 0;
  private density = 0;
  private slow = 0;
  private frames = 0;
  /** Aviso de que la GPU ha terminado el último fotograma. */
  private fence: WebGLSync | null = null;

  add(scene: Drawable): void {
    this.scenes.add(scene);
  }

  /** Quita la escena y, si era la última, libera el contexto WebGL. */
  remove(scene: Drawable): void {
    this.scenes.delete(scene);
    this.active.delete(scene);
    if (this.scenes.size > 0) return;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer = null;
    this.fence = null;
    this.failed = false;
  }

  /** Solo se pintan las escenas que están cerca de la pantalla. */
  setVisible(scene: Drawable, visible: boolean): void {
    if (visible) {
      this.active.add(scene);
      this.wake();
    } else {
      this.active.delete(scene);
    }
  }

  wake(): void {
    if (this.raf || this.active.size === 0) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  get pixelRatio(): number {
    return Math.min(window.devicePixelRatio || 1, DENSITIES[this.density]);
  }

  private tick(now: number): void {
    this.raf = 0;
    if (this.gpuBusy()) {
      this.raf = requestAnimationFrame((t) => this.tick(t));
      return;
    }
    const elapsed = Math.max(0, now - this.last);
    this.last = now;
    let again = false;
    for (const scene of this.active) {
      if (!scene.advance(Math.min(MAX_STEP, elapsed / 1000), now / 1000))
        continue;
      this.paint(scene);
      again = true;
    }
    if (!again) {
      this.frames = 0;
      this.slow = 0;
      return;
    }
    this.measure(elapsed);
    this.mark();
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  /**
   * Un lienzo oculto no frena al navegador: sin esto, una GPU lenta acumularía
   * fotogramas pendientes y la página iría con retraso.
   */
  private mark(): void {
    const gl = this.renderer?.getContext() as
      | WebGL2RenderingContext
      | undefined;
    if (!gl) return;
    this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }

  private gpuBusy(): boolean {
    const gl = this.renderer?.getContext() as
      | WebGL2RenderingContext
      | undefined;
    if (!gl || !this.fence) return false;
    if (gl.clientWaitSync(this.fence, 0, 0) === gl.TIMEOUT_EXPIRED) return true;
    gl.deleteSync(this.fence);
    this.fence = null;
    return false;
  }

  /** Baja la resolución si el dispositivo no llega; nunca la vuelve a subir. */
  private measure(elapsed: number): void {
    this.frames++;
    // El primer fotograma tras un descanso compila shaders: no es representativo.
    if (this.frames < 4) return;
    this.slow += elapsed;
    if (this.frames < SAMPLE && this.slow < 1000) return;
    const mean = this.slow / (this.frames - 3);
    if (mean > SLOW_FRAME && this.density < DENSITIES.length - 1) {
      this.density++;
    }
    this.frames = 0;
    this.slow = 0;
  }

  private paint(scene: Drawable): void {
    const renderer = this.getRenderer();
    const output = scene.output;
    if (!output) return;
    const ratio = this.pixelRatio;
    const w = Math.max(1, Math.round(scene.width * ratio));
    const h = Math.max(1, Math.round(scene.height * ratio));
    if (output.canvas.width !== w || output.canvas.height !== h) {
      output.canvas.width = w;
      output.canvas.height = h;
    }
    if (!renderer) {
      scene.painted(false);
      return;
    }
    // El lienzo oculto solo crece: cada escena usa la esquina que necesita.
    const buffer = renderer.domElement;
    if (buffer.width < w || buffer.height < h) {
      renderer.setSize(
        Math.max(buffer.width, w),
        Math.max(buffer.height, h),
        false
      );
    }
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    renderer.render(scene.scene, scene.camera);
    output.clearRect(0, 0, w, h);
    output.drawImage(buffer, 0, buffer.height - h, w, h, 0, 0, w, h);
    scene.painted(true);
  }

  private getRenderer(): THREE.WebGLRenderer | null {
    if (this.renderer || this.failed) return this.renderer;
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power'
      });
    } catch {
      this.failed = true;
      return null;
    }
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(1, 1, false);
    this.renderer.setScissorTest(true);
    // Si el navegador recupera el contexto, hay que volver a pintarlo todo.
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      for (const scene of this.scenes) scene.invalidate();
    });
    return this.renderer;
  }
}

export const renderLoop = new RenderLoop();
