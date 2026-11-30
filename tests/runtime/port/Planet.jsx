import { useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';

function Moon(props) {
  const ref = useRef();
  useFrame((state, delta) => {
    ref.current.rotation.y += delta * 0.5;
    ref.current.position.x = Math.sin(state.clock.elapsedTime) * 3;
  });
  return (
    <mesh ref={ref} {...props} castShadow>
      <sphereGeometry args={[0.3, 32, 32]} />
      <meshStandardMaterial color="silver" roughness={0.9} />
    </mesh>
  );
}

function Planet({ color = 'royalblue', onPick }) {
  const [hovered, setHovered] = useState(false);
  const [spin, setSpin] = useState(true);
  const body = useRef();
  const { camera } = useThree();

  useFrame((_, dt) => {
    if (spin) body.current.rotation.y += dt;
    body.current.scale.setScalar(hovered ? 1.2 : 1);
  });

  return (
    <group position={[0, 1, 0]}>
      <mesh
        ref={body}
        castShadow
        onClick={() => { setSpin(!spin); onPick?.(color); }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <icosahedronGeometry args={[1, 2]} />
        <meshPhysicalMaterial color={hovered ? 'orange' : color} clearcoat={0.6} roughness={0.3} side={THREE.DoubleSide} wireframe={false} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} receiveShadow>
        <torusGeometry args={[1.8, 0.05, 8, 64]} />
        <meshBasicMaterial color={0xffd27f} transparent opacity={0.6} />
      </mesh>
      <Moon position={[3, 0, 0]} />
      <Html center>label</Html>
    </group>
  );
}

export default function Space() {
  const [picked, setPicked] = useState('');
  return (
    <div className="space" style={{ height: 400 }}>
      <Canvas shadows camera={{ position: [0, 3, 8], fov: 50 }} dpr={[1, 2]} gl={{ antialias: true }}>
        <color attach="background" args={['#05070f']} />
        <fog attach="fog" args={['#05070f', 10, 40]} />
        <ambientLight intensity={0.4} />
        <hemisphereLight args={['skyblue', '#101020', 0.6]} />
        <directionalLight position={[5, 10, 5]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
        <spotLight position={[-4, 6, 2]} angle={0.5} penumbra={0.4} color="white" />
        <pointLight position={[0, -2, 0]} color="#ff8040" intensity={3} distance={8} />
        <Planet onPick={(c) => setPicked(c)} />
        <mesh rotation-x={-Math.PI / 2} position-y={-1} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#223" />
        </mesh>
        <mesh position={[4, 0, -2]}>
          <cylinderGeometry args={[0.5, 0.5, 2, 24]} />
          <meshToonMaterial color="tomato" />
        </mesh>
        <OrbitControls enablePan={false} maxDistance={20} makeDefault />
      </Canvas>
      {picked && <p className="picked">Picked {picked}</p>}
    </div>
  );
}
