// serpentine/world.js — the nest: a shallow bowl of dark soil, dry leaves, twigs and a few
// pebbles; a warm key light with soft shadows, a cool rim light that outlines every glossy
// body, and a studio environment for the reflections the scales live on.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { floorY, rng } from './sim.js';

function canvasTex(size, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function soilTexture(rand) {
  return canvasTex(512, (g, n) => {
    g.fillStyle = '#16110d'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 7000; i++) {
      const x = rand() * n, y = rand() * n, r = 0.8 + rand() * 3.2;
      const l = 8 + rand() * 16;
      g.fillStyle = `hsl(${18 + rand() * 16}, ${18 + rand() * 20}%, ${l}%)`;
      g.globalAlpha = 0.3 + rand() * 0.5;
      g.beginPath(); g.ellipse(x, y, r, r * (0.4 + rand() * 0.6), rand() * 3.14, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  });
}

function leafTexture() {
  return canvasTex(256, (g, n) => {
    g.clearRect(0, 0, n, n);
    const grd = g.createLinearGradient(0, 0, n, 0);
    grd.addColorStop(0, '#d7c4a0'); grd.addColorStop(1, '#f2e6cc');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(8, n / 2);
    g.bezierCurveTo(n * 0.3, n * 0.02, n * 0.75, n * 0.08, n - 6, n / 2);
    g.bezierCurveTo(n * 0.75, n * 0.92, n * 0.3, n * 0.98, 8, n / 2);
    g.fill();
    g.strokeStyle = 'rgba(80,55,35,0.55)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(8, n / 2); g.lineTo(n - 10, n / 2); g.stroke();
    g.lineWidth = 1.4;
    for (let i = 1; i < 9; i++) {
      const x = (i / 9) * n * 0.9;
      g.beginPath(); g.moveTo(x, n / 2); g.quadraticCurveTo(x + 18, n / 2 - 30, x + 34, n * 0.2 + i * 2); g.stroke();
      g.beginPath(); g.moveTo(x, n / 2); g.quadraticCurveTo(x + 18, n / 2 + 30, x + 34, n * 0.8 - i * 2); g.stroke();
    }
    // speckles
    for (let i = 0; i < 400; i++) {
      g.fillStyle = `rgba(60,40,25,${Math.random() * 0.25})`;
      g.fillRect(Math.random() * n, Math.random() * n, 2, 2);
    }
  });
}

export function createWorld({ quality, seed = 3 }) {
  const rand = rng(seed);
  const hi = quality === 'high';
  const root = new THREE.Group();

  // ground bowl
  const seg = hi ? 160 : 96;
  const gGeo = new THREE.PlaneGeometry(12, 12, seg, seg);
  gGeo.rotateX(-Math.PI / 2);
  const p = gGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const n = Math.sin(x * 7.1 + z * 3.3) * 0.006 + Math.sin(x * 17.3 - z * 13.1) * 0.003;
    p.setY(i, floorY(x, z) + n - 0.004);
  }
  gGeo.computeVertexNormals();
  const soil = soilTexture(rand);
  soil.wrapS = soil.wrapT = THREE.RepeatWrapping;
  soil.repeat.set(6, 6);
  const ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ map: soil, roughness: 0.96, metalness: 0, color: 0xb8a898 }));
  ground.receiveShadow = true;
  root.add(ground);

  // dry leaves
  const leafGeo = new THREE.PlaneGeometry(1, 0.5, 8, 2);
  leafGeo.rotateX(-Math.PI / 2);
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i);
    lp.setY(i, -Math.abs(z) * 0.35 + x * x * 0.18);     // cupped and curled
  }
  leafGeo.computeVertexNormals();
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTexture(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 });
  const nLeaves = hi ? 340 : 180;
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, nLeaves);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3();
  const col = new THREE.Color();
  const tints = ['#6a4426', '#55351e', '#7d5530', '#3f2a1a', '#5f3220', '#6f6442', '#4a3a24'];
  for (let i = 0; i < nLeaves; i++) {
    const r = 0.3 + Math.pow(rand(), 0.8) * 3.8, a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const sc = 0.14 + rand() * 0.22;
    v.set(x, floorY(x, z) + 0.008 + rand() * 0.02, z);
    e.set((rand() - 0.5) * 0.5, rand() * Math.PI * 2, (rand() - 0.5) * 0.4);
    q.setFromEuler(e);
    s.set(sc, sc, sc * (0.8 + rand() * 0.4));
    m.compose(v, q, s);
    leaves.setMatrixAt(i, m);
    leaves.setColorAt(i, col.set(tints[Math.floor(rand() * tints.length)]).multiplyScalar(0.6 + rand() * 0.5));
  }
  leaves.receiveShadow = true;
  leaves.castShadow = false;     // litter on the bowl's rim would throw leaf shadows onto the snakes
  root.add(leaves);

  // twigs
  const twigGeo = new THREE.CylinderGeometry(0.012, 0.018, 1, 6);
  twigGeo.rotateZ(Math.PI / 2);
  const twigs = new THREE.InstancedMesh(twigGeo, new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.9 }), hi ? 60 : 30);
  for (let i = 0; i < twigs.count; i++) {
    const r = 0.8 + rand() * 3.4, a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const len = 0.25 + rand() * 0.7;
    v.set(x, floorY(x, z) + 0.012, z);
    e.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.1);
    q.setFromEuler(e);
    s.set(len, 0.7 + rand() * 0.8, 0.7 + rand() * 0.8);
    m.compose(v, q, s);
    twigs.setMatrixAt(i, m);
  }
  twigs.castShadow = false; twigs.receiveShadow = true;
  root.add(twigs);

  // pebbles
  const pebGeo = new THREE.IcosahedronGeometry(1, 2);
  const pebbles = new THREE.InstancedMesh(pebGeo, new THREE.MeshStandardMaterial({ color: 0x6d655c, roughness: 0.7 }), 36);
  for (let i = 0; i < pebbles.count; i++) {
    const r = 1.6 + rand() * 2.8, a = rand() * Math.PI * 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const sc = 0.03 + rand() * 0.07;
    v.set(x, floorY(x, z) + sc * 0.3, z);
    e.set(rand() * 3, rand() * 3, rand() * 3);
    q.setFromEuler(e);
    s.set(sc * (1 + rand() * 0.6), sc * 0.6, sc);
    m.compose(v, q, s);
    pebbles.setMatrixAt(i, m);
    pebbles.setColorAt(i, col.setHSL(0.08, 0.08 + rand() * 0.1, 0.28 + rand() * 0.25));
  }
  pebbles.castShadow = false; pebbles.receiveShadow = true;
  root.add(pebbles);

  // lights
  const key = new THREE.DirectionalLight(0xffe2c0, 3.2);
  key.position.set(-2.4, 4.2, 1.8);
  key.castShadow = true;
  key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
  const sc = key.shadow.camera;
  sc.left = -2.4; sc.right = 2.4; sc.top = 2.4; sc.bottom = -2.4; sc.near = 0.5; sc.far = 10;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  const rim = new THREE.DirectionalLight(0xbcd2ff, 2.8);
  rim.position.set(2.2, 2.0, -3.2);
  const hemi = new THREE.HemisphereLight(0x9fb0c8, 0x3a2616, 0.42);
  root.add(key, key.target, rim, hemi);

  function setupEnvironment(renderer, scene) {
    const pm = new THREE.PMREMGenerator(renderer);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    scene.environment = env;
    scene.environmentIntensity = 0.62;
    scene.background = new THREE.Color(0x0a0908);
    scene.fog = new THREE.FogExp2(0x0a0908, 0.16);
    return env;
  }

  return { root, key, rim, hemi, setupEnvironment };
}
