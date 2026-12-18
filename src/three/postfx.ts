import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createGradientEnvironment } from './kit';
import type { QualityTier } from '../perf/quality';

// Lazy post-processing chunk: only imported by CoreScene / WorkScene on high and balanced tiers.
// Low tier never downloads or parses EffectComposer, UnrealBloomPass, OutputPass, RoomEnvironment or GradeShader.
export const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.055 },
    uVignette: { value: 0.42 },
    uAberration: { value: 0.0016 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uAberration;
    uniform vec2 uResolution;
    varying vec2 vUv;
    float hash(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    void main() {
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r2 = dot(c, c);
      // gentle chromatic split toward the edges
      vec2 off = c * r2 * uAberration * 8.0;
      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;
      // vignette
      col *= 1.0 - smoothstep(0.18, 0.78, r2) * uVignette;
      // film grain (animated, luminance-aware)
      float n = hash(gl_FragCoord.xy + fract(uTime) * 431.7) - 0.5;
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col += n * uGrain * (1.0 - lum * 0.55);
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export interface PostFX {
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  grade: ShaderPass;
  render: (time: number, dt: number) => void;
  resize: (w: number, h: number) => void;
  dispose: () => void;
}

export function createPostFX(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  opts: { bloom?: number; radius?: number; threshold?: number; grain?: number; vignette?: number; aberration?: number; samples?: number } = {}
): PostFX {
  const size = renderer.getSize(new THREE.Vector2());
  const dpr = renderer.getPixelRatio();
  const target = new THREE.WebGLRenderTarget(Math.max(1, Math.floor(size.x * dpr)), Math.max(1, Math.floor(size.y * dpr)), {
    type: THREE.HalfFloatType,
    samples: opts.samples ?? 4,
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), opts.bloom ?? 0.8, opts.radius ?? 0.55, opts.threshold ?? 0.72);
  composer.addPass(bloom);
  const output = new OutputPass();
  composer.addPass(output);
  const grade = new ShaderPass(GradeShader);
  grade.uniforms.uGrain.value = opts.grain ?? 0.055;
  grade.uniforms.uVignette.value = opts.vignette ?? 0.42;
  grade.uniforms.uAberration.value = opts.aberration ?? 0.0016;
  grade.uniforms.uResolution.value.set(size.x, size.y);
  composer.addPass(grade);

  return {
    composer,
    bloom,
    grade,
    render(time: number, dt: number) {
      grade.uniforms.uTime.value = time;
      composer.render(dt);
    },
    resize(w: number, h: number) {
      composer.setSize(w, h);
      const pr = renderer.getPixelRatio();
      target.setSize(Math.max(1, Math.floor(w * pr)), Math.max(1, Math.floor(h * pr)));
      bloom.setSize(w, h);
      grade.uniforms.uResolution.value.set(w, h);
    },
    dispose() {
      target.dispose();
      composer.dispose();
    },
  };
}

/** Full studio environment for high tier (RoomEnvironment PMREM); balanced uses the cheap gradient. */
export function createEnvironment(renderer: THREE.WebGLRenderer, tier: QualityTier = 'high'): THREE.Texture {
  if (tier !== 'high') return createGradientEnvironment(renderer);
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envScene = new RoomEnvironment();
  const target = pmrem.fromScene(envScene, 0.04);
  envScene.dispose?.();
  pmrem.dispose();
  return target.texture;
}

