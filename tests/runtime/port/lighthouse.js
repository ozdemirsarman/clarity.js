import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import Stats from 'three/addons/libs/stats.module.js';

// The layout most three.js scripts have: the names at the top, the scene built in init().
let camera, scene, renderer, controls, stats;
let lamp, tower, mixer;
let turns = 0, speed = 0.5;
const HEIGHT = 6, timer = new THREE.Timer();

init();

function init() {

	camera = new THREE.PerspectiveCamera( 45, window.innerWidth / window.innerHeight, 0.5, 400 );
	camera.position.set( 14, 9, 14 );

	scene = new THREE.Scene();
	scene.background = new THREE.Color( 0x0b1622 );
	scene.fog = new THREE.FogExp2( 0x0b1622, 0.02 );

	scene.add( new THREE.HemisphereLight( 0x8899bb, 0x112233, 1.5 ) );

	tower = new THREE.Mesh( new THREE.CylinderGeometry( 1, 1.6, HEIGHT, 24 ), new THREE.MeshStandardMaterial( { color: 'whitesmoke' } ) );
	tower.position.y = HEIGHT / 2;
	scene.add( tower );

	lamp = new THREE.Group();
	lamp.position.set( 0, HEIGHT + 0.5, 0 );
	const beam = new THREE.SpotLight( 0xffeeaa, 40, 60, Math.PI / 8 );
	beam.position.set( 0, 0, 0.5 );
	lamp.add( beam );
	const glass = new THREE.Mesh( new THREE.SphereGeometry( 0.6 ), new THREE.MeshBasicMaterial( { color: 0xffeeaa } ) );
	lamp.add( glass );
	scene.add( lamp );

	const rock = new THREE.Mesh( new THREE.DodecahedronGeometry( 3 ), new THREE.MeshStandardMaterial( { color: 0x445566, flatShading: true } ) );
	rock.position.multiplyScalar( 2 );
	scene.add( rock );

	new GLTFLoader().load( 'models/gull.glb', function ( gltf ) {

		gltf.scene.position.set( 4, 9, 0 );
		scene.add( gltf.scene );
		mixer = new THREE.AnimationMixer( gltf.scene );

	} );

	renderer = new THREE.WebGLRenderer( { antialias: true } );
	renderer.setPixelRatio( window.devicePixelRatio );
	renderer.setSize( window.innerWidth, window.innerHeight );
	renderer.setAnimationLoop( animate );
	document.body.appendChild( renderer.domElement );

	controls = new OrbitControls( camera, renderer.domElement );
	controls.target.set( 0, HEIGHT / 2, 0 );
	controls.enableDamping = true;

	stats = new Stats();
	document.body.appendChild( stats.dom );

	window.addEventListener( 'resize', onWindowResize );
	window.addEventListener( 'keydown', ( event ) => { if ( event.key === 'ArrowUp' ) speed += 0.25; } );

}

function onWindowResize() {

	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize( window.innerWidth, window.innerHeight );
	render();

}

function animate() {

	timer.update();
	const delta = timer.getDelta();
	lamp.rotation.y += delta * speed;
	turns = Math.floor( lamp.rotation.y / ( Math.PI * 2 ) );
	if ( mixer ) mixer.update( delta );
	controls.update();
	stats.update();
	render();

}

function render() {

	renderer.render( scene, camera );

}
