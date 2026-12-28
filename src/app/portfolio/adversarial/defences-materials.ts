import * as THREE from 'three';

import { COLORS } from '../quantum/three-kit';

/** Ruido suave en 3D, para deformar y disolver. */
const NOISE = /* glsl */ `
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
          mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
          mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
`;

/**
 * Una entrada o una respuesta. `uSpike` la deforma (0: esfera lisa, 1: atacada)
 * y `uDissolve` la deshace (0: entera, 1: nada).
 */
export function itemMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(COLORS.accent) },
      uSpike: { value: 0 },
      uDissolve: { value: 0 },
      uTime: { value: 0 }
    },
    vertexShader: /* glsl */ `
      ${NOISE}
      uniform float uSpike;
      uniform float uTime;
      varying vec3 vLocal;
      varying vec3 vView;
      void main() {
        vec3 dir = normalize(position);
        float n = noise(dir * 3.4 + vec3(0.0, uTime * 1.3, 0.0));
        float bump = pow(n, 2.0) * 1.7 - 0.28;
        vec3 p = position * (1.0 + uSpike * bump);
        vLocal = dir;
        vec4 view = modelViewMatrix * vec4(p, 1.0);
        vView = view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform vec3 uColor;
      uniform float uDissolve;
      varying vec3 vLocal;
      varying vec3 vView;
      void main() {
        float n = noise(vLocal * 5.0) * 0.7 + noise(vLocal * 11.0) * 0.3;
        float left = n - uDissolve * 1.05;
        if (uDissolve > 0.0 && left < 0.0) discard;
        // La normal sale de la forma ya deformada.
        vec3 normal = normalize(cross(dFdx(vView), dFdy(vView)));
        float light = clamp(dot(normal, normalize(vec3(-0.4, 0.8, 0.6))), 0.0, 1.0);
        float rim = pow(1.0 - clamp(dot(normal, normalize(-vView)), 0.0, 1.0), 2.5);
        vec3 color = uColor * mix(0.6, 1.2, light) + 0.18 * rim;
        if (uDissolve > 0.0) color = mix(vec3(0.05), color, smoothstep(0.0, 0.06, left));
        gl_FragColor = vec4(color, 1.0);
        #include <colorspace_fragment>
      }
    `
  });
}

/** Lámina de cristal: casi transparente, con el canto marcado. `uPulse` la ilumina. */
export function glassMaterial(
  color: number,
  round = false
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    defines: round ? { ROUND: '' } : {},
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uPulse: { value: 0 },
      uArmour: { value: 0 },
      uArmourColor: { value: new THREE.Color(COLORS.green) }
    },
    vertexShader: /* glsl */ `
      varying vec2 vPlate;
      void main() {
        vPlate = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uArmourColor;
      uniform float uPulse;
      uniform float uArmour;
      varying vec2 vPlate;
      void main() {
        #ifdef ROUND
          float d = length(vPlate);
        #else
          vec2 q = abs(vPlate) - 0.86;
          float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) + 0.86;
        #endif
        float w = fwidth(d);
        float inside = 1.0 - smoothstep(1.0 - 1.5 * w, 1.0, d);
        float thick = 0.03 + 0.05 * uArmour;
        float border = smoothstep(1.0 - thick - 1.5 * w, 1.0 - thick, d);
        // El pulso recorre la lámina del centro al borde.
        float ring = exp(-pow((length(vPlate) - 1.3 * (1.0 - uPulse)) * 4.0, 2.0)) * uPulse;
        #ifndef ROUND
          vec2 cell = abs(fract(vPlate * 2.5) - 0.5);
          float dots = 1.0 - smoothstep(0.05, 0.05 + 3.0 * w, length(cell));
        #else
          float dots = 0.0;
        #endif
        vec3 color = mix(uColor, uArmourColor, border * uArmour);
        float alpha = inside * clamp(0.1 + 0.8 * border + 0.45 * dots + 0.6 * ring, 0.0, 0.95);
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(color, alpha);
        #include <colorspace_fragment>
      }
    `
  });
}
