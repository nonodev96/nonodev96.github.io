import { authorColor, type Palette_t, type Rgb_t } from './colors';
import { FILE_SIZE, GLOW_S, type Scene } from './scene';

export interface Camera_t {
  x: number;
  y: number;
  /** Píxeles del lienzo por unidad. */
  zoom: number;
  /** Píxeles del lienzo por cada uno de la página. */
  ratio: number;
}

const VERTEX = `#version 300 es
precision highp float;
uniform vec3 camera;
uniform vec2 size;
out vec4 color;
out vec2 at;
flat out float radius;
vec2 corner() { return vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; }
vec2 toPixels(vec2 p) { return (p - camera.xy) * camera.z; }
void put(vec2 pixels) { gl_Position = vec4(pixels * vec2(2, -2) / size, 0, 1); }
void disc(vec2 center, float r) {
  radius = max(r * camera.z, 1.);
  at = corner() * (radius + 1.);
  put(toPixels(center) + at);
}
`;

/** Los archivos: la posición de su carpeta está en una textura. */
const FILES = `${VERTEX}
uniform highp sampler2D folders;
uniform float time;
uniform vec3 added;
uniform vec3 modified;
layout(location = 0) in vec4 file;
layout(location = 1) in vec4 tint;
void main() {
  int i = int(file.x);
  int width = textureSize(folders, 0).x;
  vec2 folder = texelFetch(folders, ivec2(i % width, i / width), 0).xy;
  float since = time - file.w;
  // Los rayos llegan uno tras otro: hasta entonces no se nota.
  float glow = since < 0. ? 0. : clamp(1. - since / ${GLOW_S.toFixed(1)}, 0., 1.);
  float grown = tint.a > 0. ? smoothstep(0., .25, since) : 1.;
  color = vec4(mix(tint.rgb, tint.a > 0. ? added : modified, glow * .7), grown);
  disc(folder + file.yz, (2.5 + 2.2 * glow) * grown);
}`;

const DISCS = `${VERTEX}
layout(location = 0) in vec4 place;
layout(location = 1) in vec4 tint;
void main() { color = tint; disc(place.xy, place.z); }`;

/** Los trozos de cada rama curva. */
const BENDS = 10;

/** Las ramas: siguen un poco la dirección de la que salen, y se afinan. */
const BRANCHES = `${VERTEX}
uniform vec3 line;
uniform float ratio;
layout(location = 0) in vec4 ends;
layout(location = 1) in vec4 shape;
void main() {
  vec2 a = toPixels(ends.xy);
  vec2 b = toPixels(ends.zw);
  vec2 bend = toPixels(shape.xy);
  float t = float(gl_VertexID >> 1) / ${BENDS}.;
  vec2 along = 2. * (1. - t) * (bend - a) + 2. * t * (b - bend);
  along = normalize(along + 1e-4);
  vec2 center = mix(mix(a, bend, t), mix(bend, b, t), t);
  // De lejos, más finas.
  float wide = max(mix(shape.z, shape.w, t) * clamp(camera.z, ratio * .4, ratio), .6);
  color = vec4(line, 1);
  put(center + vec2(-along.y, along.x) * (float(gl_VertexID & 1) * 2. - 1.) * wide);
}`;

/** Los rayos salen del autor y se abren hacia el archivo. */
const BEAMS = `${VERTEX}
uniform float ratio;
layout(location = 0) in vec4 ends;
layout(location = 1) in vec4 tint;
void main() {
  vec2 c = corner();
  float t = c.x * .5 + .5;
  // Al principio aún no han llegado.
  float reach = clamp((1. - tint.a) * 6., 0., 1.);
  vec2 a = toPixels(ends.xy);
  vec2 b = mix(a, toPixels(ends.zw), reach);
  vec2 along = normalize(b - a + 1e-4);
  color = vec4(tint.rgb, tint.a * mix(.15, .9, t));
  put(mix(a, b, t) + vec2(-along.y, along.x) * c.y * mix(.5, 1.8, t) * ratio);
}`;

const ROUND = `#version 300 es
precision highp float;
in vec4 color;
in vec2 at;
flat in float radius;
out vec4 result;
void main() {
  float cover = clamp(radius + .5 - length(at), 0., 1.) * color.a;
  result = vec4(color.rgb * cover, cover);
}`;

/** Un brillo que se difumina. */
const SOFT = `#version 300 es
precision highp float;
uniform float light;
in vec4 color;
in vec2 at;
flat in float radius;
out vec4 result;
void main() {
  float far = clamp(1. - length(at) / radius, 0., 1.);
  float cover = far * far * color.a;
  // Sin tapar lo de debajo, suma luz.
  result = vec4(color.rgb * cover, cover * (1. - light));
}`;

const FLAT = `#version 300 es
precision highp float;
in vec4 color;
out vec4 result;
void main() { result = vec4(color.rgb * color.a, color.a); }`;

/** En píxeles de la página. */
export const AUTHOR_RADIUS = 13;
const KINDS = { A: 'added', M: 'modified', D: 'removed' } as const;

/** Números por raya o círculo suelto. */
const SHAPE_SIZE = 8;
const TEXTURE_WIDTH = 256;

interface Program_t {
  program: WebGLProgram;
  shape: WebGLVertexArrayObject;
  buffer: WebGLBuffer;
  uniform: (name: string) => WebGLUniformLocation | null;
}

/** Una lista de rayas o círculos que se rehace en cada fotograma. */
class Shapes {
  data = new Float32Array(SHAPE_SIZE * 256);
  count = 0;

  add(a: number, b: number, c: number, d: number, [e, f, g]: Rgb_t, h: number) {
    const at = this.count++ * SHAPE_SIZE;
    if (at + SHAPE_SIZE > this.data.length) {
      const larger = new Float32Array(this.data.length * 2);
      larger.set(this.data);
      this.data = larger;
    }
    this.data[at] = a;
    this.data[at + 1] = b;
    this.data[at + 2] = c;
    this.data[at + 3] = d;
    this.data[at + 4] = e;
    this.data[at + 5] = f;
    this.data[at + 6] = g;
    this.data[at + 7] = h;
  }
}

/**
 * Dibuja la escena con WebGL2. Los archivos se quedan en la memoria de la tarjeta
 * gráfica y solo se le mandan los que cambian, así que da casi igual cuántos haya.
 */
export class Renderer {
  private readonly gl: WebGL2RenderingContext;
  private readonly files: Program_t;
  private readonly discs: Program_t;
  private readonly halos: Program_t;
  private readonly branches: Program_t;
  private readonly beams: Program_t;
  private readonly folders: Float32Array;
  private readonly rows: number;
  private readonly authorTints: Rgb_t[];
  private readonly shapes = new Shapes();

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly scene: Scene
  ) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: true });
    if (!gl) throw new Error('WebGL2');
    this.gl = gl;
    this.files = this.program(FILES, ROUND, [4, 4]);
    this.halos = this.program(DISCS, SOFT, [4, 4]);
    this.branches = this.program(BRANCHES, FLAT, [4, 4]);
    this.beams = this.program(BEAMS, FLAT, [4, 4]);
    this.discs = this.program(DISCS, ROUND, [4, 4]);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.files.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, scene.files.byteLength, gl.DYNAMIC_DRAW);
    this.rows = Math.ceil(scene.folderCount / TEXTURE_WIDTH);
    this.folders = new Float32Array(TEXTURE_WIDTH * this.rows * 2);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG32F, TEXTURE_WIDTH, this.rows);
    // Sin esto no se puede leer: los decimales de 32 bits no se suavizan.
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.authorTints = scene.authorNames.map(authorColor);
  }

  draw(camera: Camera_t, palette: Palette_t): void {
    const { gl, canvas, scene, shapes } = this;
    this.upload();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...palette.background, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    const { x, y, parents } = scene;
    shapes.count = 0;
    for (let i = 1; i < parents.length; i++)
      if (scene.exists(i)) this.branch(i);
    this.use(this.branches, camera);
    gl.uniform3f(this.branches.uniform('line'), ...palette.line);
    this.drawShapes(this.branches, camera, (BENDS + 1) * 2);
    shapes.count = 0;
    for (let i = 0; i < parents.length; i++)
      if (scene.exists(i)) shapes.add(x[i], y[i], 2, 0, palette.line, 1);
    this.drawShapes(this.discs, camera);

    this.drawHalos(camera, palette);
    this.use(this.files, camera);
    gl.uniform1f(this.files.uniform('time'), scene.time);
    gl.uniform3f(this.files.uniform('added'), ...palette.added);
    gl.uniform3f(this.files.uniform('modified'), ...palette.modified);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, scene.fileCount);

    shapes.count = 0;
    for (const ghost of scene.ghosts) {
      const life = Math.min(ghost.life, 1);
      shapes.add(
        x[ghost.folder] + ghost.x,
        y[ghost.folder] + ghost.y,
        2.5 + 2.2 * life,
        0,
        palette.removed,
        life
      );
    }
    this.drawShapes(this.discs, camera);

    shapes.count = 0;
    for (const beam of scene.beams) {
      const author = scene.authors.get(beam.author);
      if (!author || beam.life > 1) continue;
      shapes.add(
        author.x,
        author.y,
        x[beam.folder] + beam.x,
        y[beam.folder] + beam.y,
        palette[KINDS[beam.change]],
        beam.life
      );
    }
    this.drawShapes(this.beams, camera);
    shapes.count = 0;
    // Los autores miden lo mismo de cerca que de lejos.
    const radius = (AUTHOR_RADIUS * camera.ratio) / camera.zoom;
    for (const author of scene.authors.values()) {
      const alpha = Math.max(0, scene.presence(author));
      const tint = this.authorTints[author.id];
      shapes.add(
        author.x,
        author.y,
        radius * 1.15,
        0,
        palette.background,
        alpha
      );
      shapes.add(author.x, author.y, radius, 0, tint, alpha);
    }
    this.drawShapes(this.discs, camera);
  }

  /** Una rama: más gruesa cuantos más archivos cuelgan de ella. */
  private branch(folder: number): void {
    const { x, y, parents } = this.scene;
    const from = parents[folder];
    const before = parents[from];
    const dx = x[folder] - x[from];
    const dy = y[folder] - y[from];
    let bendX = x[from] + dx / 2;
    let bendY = y[from] + dy / 2;
    if (before >= 0) {
      const inX = x[from] - x[before];
      const inY = y[from] - y[before];
      const scale =
        (0.3 * Math.hypot(dx, dy)) / Math.max(Math.hypot(inX, inY), 1);
      bendX = x[from] + dx * 0.25 + inX * scale;
      bendY = y[from] + dy * 0.25 + inY * scale;
    }
    const wide = 0.45 + 0.22 * Math.log2(1 + this.scene.filesUnder(folder));
    this.shapes.add(
      x[from],
      y[from],
      x[folder],
      y[folder],
      [bendX, bendY, wide],
      wide * 0.6
    );
  }

  /** El brillo de lo que se acaba de tocar y de los autores. */
  private drawHalos(camera: Camera_t, palette: Palette_t): void {
    const { gl, scene, shapes } = this;
    const unit = camera.ratio / camera.zoom;
    const strength = palette.isDark ? 0.5 : 0.3;
    shapes.count = 0;
    for (const beam of scene.beams) {
      // Brilla cuando llega el rayo.
      const life = Math.min(1, (1 - beam.life) * 6) * beam.life;
      if (life <= 0) continue;
      shapes.add(
        scene.x[beam.folder] + beam.x,
        scene.y[beam.folder] + beam.y,
        Math.max(14, 16 * unit),
        0,
        palette[KINDS[beam.change]],
        life * strength
      );
    }
    for (const author of scene.authors.values())
      shapes.add(
        author.x,
        author.y,
        AUTHOR_RADIUS * 3.5 * unit,
        0,
        this.authorTints[author.id],
        Math.max(0, scene.presence(author)) * strength
      );
    this.use(this.halos, camera);
    gl.uniform1f(this.halos.uniform('light'), Number(palette.isDark));
    this.drawShapes(this.halos, camera);
  }

  /** Suelta la memoria de la tarjeta gráfica sin esperar al recolector. */
  dispose(): void {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  private upload(): void {
    const { gl, scene, folders } = this;
    for (let i = 0; i < scene.folderCount; i++) {
      folders[i * 2] = scene.x[i];
      folders[i * 2 + 1] = scene.y[i];
    }
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      0,
      0,
      TEXTURE_WIDTH,
      this.rows,
      gl.RG,
      gl.FLOAT,
      folders
    );
    const from = scene.changedFrom;
    const to = Math.min(scene.changedTo, scene.fileCount);
    if (from < to) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.files.buffer);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        from * FILE_SIZE * 4,
        scene.files,
        from * FILE_SIZE,
        (to - from) * FILE_SIZE
      );
    }
    scene.changedFrom = Number.POSITIVE_INFINITY;
    scene.changedTo = 0;
  }

  private drawShapes(program: Program_t, camera: Camera_t, corners = 4): void {
    const { gl, shapes } = this;
    if (!shapes.count) return;
    this.use(program, camera);
    gl.bindBuffer(gl.ARRAY_BUFFER, program.buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      shapes.data,
      gl.STREAM_DRAW,
      0,
      shapes.count * SHAPE_SIZE
    );
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, corners, shapes.count);
  }

  private use({ program, shape, uniform }: Program_t, camera: Camera_t): void {
    const { gl, canvas } = this;
    gl.useProgram(program);
    gl.bindVertexArray(shape);
    gl.uniform3f(uniform('camera'), camera.x, camera.y, camera.zoom);
    gl.uniform2f(uniform('size'), canvas.width, canvas.height);
    gl.uniform1f(uniform('ratio'), camera.ratio);
  }

  private program(
    vertex: string,
    fragment: string,
    sizes: number[]
  ): Program_t {
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment]
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error(gl.getProgramInfoLog(program) ?? 'WebGL2');
    const shape = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = sizes.reduce((sum, size) => sum + size, 0) * 4;
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(i, 1);
      offset += size * 4;
    });
    const places = new Map<string, WebGLUniformLocation | null>();
    return {
      program,
      shape,
      buffer,
      uniform: (name) => {
        if (!places.has(name))
          places.set(name, gl.getUniformLocation(program, name));
        return places.get(name)!;
      }
    };
  }
}
