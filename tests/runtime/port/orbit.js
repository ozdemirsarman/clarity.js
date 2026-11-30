import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101820);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 3, 9);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xffffff, 0.4));
const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(5, 8, 4);
sun.castShadow = true;
scene.add(sun);

const crate = new THREE.Mesh(
  new THREE.BoxGeometry(1.5, 1.5, 1.5),
  new THREE.MeshStandardMaterial({ color: 'tomato', roughness: 0.4 }),
);
crate.position.y = 1;
crate.castShadow = true;
scene.add(crate);

const ballShape = new THREE.SphereGeometry(0.5, 32, 16);
const ballSkin = new THREE.MeshStandardMaterial({ color: 0x4169e1, metalness: 0.3 });
const arm = new THREE.Group();
const ball = new THREE.Mesh(ballShape, ballSkin);
ball.position.set(3, 1, 0);
ball.castShadow = true;
arm.add(ball);
scene.add(arm);

const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#2a3340' }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  crate.rotation.y += dt * 0.8;
  arm.rotation.y -= dt * 0.5;
  ball.position.y = 1 + Math.sin(clock.elapsedTime * 2) * 0.3;
  controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
