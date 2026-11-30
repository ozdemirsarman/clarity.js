import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, BoxGeometry, MeshStandardMaterial, DirectionalLight, AmbientLight } from 'three';
const renderer = new WebGLRenderer({ canvas: document.querySelector('canvas') });
const scene = new Scene(), camera = new PerspectiveCamera(50, 1, 0.1, 100);
const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ color: 0xff8800 }));
scene.add(cube, new DirectionalLight(0xffffff, 2), new AmbientLight(0xffffff, 0.3)); camera.position.z = 3;
renderer.setAnimationLoop((t) => { cube.rotation.y = t / 1000; renderer.render(scene, camera); });
