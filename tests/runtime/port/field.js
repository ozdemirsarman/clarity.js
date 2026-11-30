import { Scene, PerspectiveCamera, WebGLRenderer, Mesh, BoxGeometry, MeshStandardMaterial, HemisphereLight, Color, Fog, Raycaster, Vector2, MathUtils } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { palette } from './palette.js';

const SPEED = 0.6;
let paused = false;

const scene = new Scene();
scene.background = new Color('midnightblue');
scene.fog = new Fog(0x191970, 8, 30);
const camera = new PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 200);
camera.position.z = 12;
camera.position.y = 4;
camera.lookAt(0, 0, 0);
const renderer = new WebGLRenderer();
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1, 0);
controls.maxDistance = 40;
controls.autoRotate = true;

scene.add(new HemisphereLight(0xffffff, 0x223344, 1.2));

const hub = new Mesh(new BoxGeometry(2, 2, 2), new MeshStandardMaterial({ color: palette.hub }));
scene.add(hub);

const boxes = [];
for (let i = 0; i < 40; i++) {
  const box = new Mesh(new BoxGeometry(0.4, 0.4, 0.4), new MeshStandardMaterial({ color: 'gold' }));
  box.position.set(MathUtils.randFloatSpread(20), MathUtils.randFloatSpread(6), MathUtils.randFloatSpread(20));
  boxes.push(box);
  scene.add(box);
}

new GLTFLoader().load('/models/rover.glb', (gltf) => {
  const rover = gltf.scene;
  rover.position.set(4, 0, 0);
  rover.scale.setScalar(0.5);
  scene.add(rover);
});

const raycaster = new Raycaster();
const pointer = new Vector2();
window.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / innerHeight) * 2 + 1;
});
window.addEventListener('keydown', (e) => { if (e.key === ' ') paused = !paused; });

function update(time) {
  hub.rotation.y = time * 0.001 * SPEED;
  hub.material.emissiveIntensity = Math.sin(time * 0.002);
  for (const box of boxes) box.rotation.x += 0.01;
}

const animate = (time) => {
  requestAnimationFrame(animate);
  if (!paused) update(time);
  controls.update();
  render();
};
function render() {
  renderer.render(scene, camera);
}
animate();
