import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { ArenaId } from './types';

/**
 * Custom cinematic color grading + subtle vignette + hit-impact chromatic aberration pass.
 * Keeps highlights punchy and deep shadows clean without washing out the midtones.
 */
const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.12 },
    uContrast: { value: 1.07 },
    uTint: { value: new THREE.Vector3(1.02, 1.0, 1.04) },
    uShadowLift: { value: new THREE.Vector3(0.008, 0.01, 0.02) },
    uVignette: { value: 0.36 },
    uAberration: { value: 0.0 },
    uFlash: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform vec3 uTint;
    uniform vec3 uShadowLift;
    uniform float uVignette;
    uniform float uAberration;
    uniform float uFlash;
    varying vec2 vUv;

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      vec2 offset = centered * uAberration * dist;
      float r = texture2D(tDiffuse, vUv - offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv + offset).b;
      vec3 col = vec3(r, g, b);

      // Contrast pivot & cool/warm lift
      col = (col - 0.18) * uContrast + 0.18;
      col = max(col, vec3(0.0)) + uShadowLift;
      col *= uTint;

      // Saturation adjustment around Rec.709 luma
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Gentle impact lift clamped strictly so attacks never flash brightly
      col += vec3(min(uFlash, 0.028));

      // Clean radial vignette keeping fighters bright in center
      float vig = 1.0 - smoothstep(0.42, 0.96, dist) * uVignette;
      col *= vig;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

const ARENA_GRADES: Record<
  ArenaId,
  { sat: number; contrast: number; tint: [number, number, number]; lift: [number, number, number]; bloom: number }
> = {
  rooftop: {
    sat: 1.12,
    contrast: 1.08,
    tint: [1.0, 1.01, 1.04],
    lift: [0.006, 0.011, 0.022],
    bloom: 0.18,
  },
  ridge: {
    sat: 1.14,
    contrast: 1.06,
    tint: [1.03, 0.98, 1.02],
    lift: [0.013, 0.008, 0.016],
    bloom: 0.2,
  },
  penthouse: {
    sat: 1.14,
    contrast: 1.09,
    tint: [1.04, 1.01, 0.96],
    lift: [0.01, 0.008, 0.014],
    bloom: 0.21,
  },
  harbor: {
    sat: 1.1,
    contrast: 1.09,
    tint: [0.97, 1.01, 1.05],
    lift: [0.008, 0.014, 0.02],
    bloom: 0.19,
  },
  colosseum: {
    sat: 1.1,
    contrast: 1.05,
    tint: [1.06, 1.01, 0.93],
    lift: [0.014, 0.011, 0.006],
    bloom: 0.12,
  },
};

export interface PostPipeline {
  render: () => void;
  setSize: (w: number, h: number) => void;
  setArenaGrade: (arenaId: ArenaId) => void;
  setImpactPulse: (aberration: number, flash: number, bloomBoost: number) => void;
  dispose: () => void;
}

export function createPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
): PostPipeline {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  // Half-resolution bloom with high threshold keeps neon/sparks crisp and prevents blown-out skin or floors!
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
    0.18,
    0.34,
    1.12
  );
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(CinematicGradeShader);
  composer.addPass(gradePass);

  composer.addPass(new OutputPass());

  let baseBloom = 0.18;

  return {
    render() {
      composer.render();
    },
    setSize(w: number, h: number) {
      composer.setSize(w, h);
      bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
    },
    setArenaGrade(arenaId: ArenaId) {
      const g = ARENA_GRADES[arenaId] ?? ARENA_GRADES.rooftop;
      baseBloom = g.bloom;
      bloomPass.strength = g.bloom;
      gradePass.uniforms.uSaturation.value = g.sat;
      gradePass.uniforms.uContrast.value = g.contrast;
      (gradePass.uniforms.uTint.value as THREE.Vector3).set(g.tint[0], g.tint[1], g.tint[2]);
      (gradePass.uniforms.uShadowLift.value as THREE.Vector3).set(g.lift[0], g.lift[1], g.lift[2]);
    },
    setImpactPulse(aberration: number, flash: number, bloomBoost: number) {
      gradePass.uniforms.uAberration.value = aberration;
      gradePass.uniforms.uFlash.value = flash;
      bloomPass.strength = baseBloom + bloomBoost;
    },
    dispose() {
      bloomPass.dispose();
      composer.dispose();
    },
  };
}
