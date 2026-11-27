// reef/postfx.js — bloom for everything that glows, then a grade: vignette, a touch of
// lens distortion at the edges, film grain, and a red pulse when the shark bites.

import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { U } from './materials.js';

export function makeEffects({ renderer, scene, camera }) {
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.75, 0.65, 1.25);   // threshold > 1: only light sources bloom
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uHurt: { value: 0 }, uWarp: { value: 0.0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; uniform float uHurt; uniform float uWarp; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 uv = vUv;
        vec2 c = uv - 0.5;
        // water: a gentle wobble that grows towards the edges
        uv += vec2(sin(uv.y*18.0 + uTime*1.3), cos(uv.x*16.0 + uTime*1.1)) * 0.0014 * (0.4 + dot(c,c)*3.0 + uWarp);
        float ca = 0.0022 * (dot(c,c) * 4.0 + uHurt * 2.0);
        vec3 col = vec3(texture2D(tDiffuse, uv + c*ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - c*ca).b);
        float vig = smoothstep(0.95, 0.25, length(c * vec2(1.1, 1.25)));
        col *= mix(0.55, 1.0, vig);
        col = mix(col, col * vec3(1.6, 0.35, 0.35), uHurt * (1.0 - vig*0.6));
        col += (hash(uv * 900.0 + uTime) - 0.5) * 0.025;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  composer.addPass(grade);
  return {
    bloom, grade,
    render: (dt) => composer.render(dt),
    setSize: (w, h) => { composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); },
    setPixelRatio: (r) => composer.setPixelRatio(r),
    dispose: () => composer.dispose(),
  };
}
