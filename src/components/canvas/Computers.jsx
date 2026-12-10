import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Preload, useGLTF } from '@react-three/drei';
import { easing } from 'maath';

// Compressed from the original 16 MB glTF with gltf-transform (meshopt
// geometry, WebP textures): about 1.4 MB.
const MODEL = './desktop_pc/scene.glb';

// The desk PC, floating gently and turning toward the pointer.
const Computer = ({ onLoaded }) => {
  const { scene } = useGLTF(MODEL);
  const group = useRef();
  const { pointer, size } = useThree();
  const narrow = size.width < 520;

  useEffect(() => onLoaded?.(), [onLoaded]);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    easing.dampE(g.rotation, [-0.02 + pointer.y * 0.05, -0.25 + pointer.x * 0.35, -0.08], 0.4, dt);
    g.position.y = (narrow ? -2.7 : -3.0) + Math.sin(t * 0.8) * 0.08;
  });

  return (
    <group ref={group} position={[0, -3.0, narrow ? 0.2 : -0.1]}>
      <primitive object={scene} scale={narrow ? 0.66 : 0.8} />
    </group>
  );
};

const ComputersCanvas = ({ eventSource }) => {
  const [loaded, setLoaded] = useState(false);
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [22, 3.5, 5.5], fov: 25 }}
      onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      gl={{ antialias: true, alpha: true }}
      eventSource={eventSource}
      eventPrefix='client'
      className={`transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'}`}
    >
      <hemisphereLight intensity={0.2} groundColor='black' />
      <pointLight position={[2, 3, 4]} intensity={1} />
      <spotLight position={[-20, 50, 10]} angle={0.12} penumbra={1} intensity={1} />
      {/* purple rim light to match the hero glow */}
      <pointLight position={[-4, 2, -6]} intensity={2.2} color='#915eff' />
      <Suspense fallback={null}>
        <Computer onLoaded={() => setLoaded(true)} />
      </Suspense>
      <Preload all />
    </Canvas>
  );
};

useGLTF.preload(MODEL);

export default ComputersCanvas;
