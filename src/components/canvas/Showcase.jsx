import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';

const W = 3.2;
const H = 1.6;

// A rounded rectangle with UVs spanning 0..1, so a cover image maps edge to edge.
function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ShapeGeometry(s, 12);
  const pos = g.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = (pos.getX(i) - x) / w;
    uv[i * 2 + 1] = (pos.getY(i) - y) / h;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

// Front card first; the rest step up, right and back.
const slot = (i) => [-0.75 + i * 0.52, -0.55 + i * 0.4, -i * 0.8];

function Card({ index, image, active, onHover, onSelect, count }) {
  const group = useRef();
  const texture = useTexture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const face = useMemo(() => roundedRect(W, H, 0.11), []);
  const rim = useMemo(() => roundedRect(W + 0.05, H + 0.05, 0.13), []);
  const [x, y, z] = slot(index);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const on = active === index;
    easing.damp3(
      g.position,
      [x + (on ? -0.12 : 0), y + Math.sin(t * 0.9 + index * 1.3) * 0.06 + (on ? 0.12 : 0), z + (on ? 0.55 : 0)],
      0.22,
      dt,
    );
    easing.damp3(g.scale, on ? [1.05, 1.05, 1.05] : [1, 1, 1], 0.2, dt);
    // cards further back dim slightly, the active one is full brightness
    const target = on ? 1 : 0.55 + 0.35 * (1 - index / count);
    easing.damp(g.children[1].material.color, 'r', target, 0.25, dt);
    easing.damp(g.children[1].material.color, 'g', target, 0.25, dt);
    easing.damp(g.children[1].material.color, 'b', target, 0.25, dt);
    g.children[0].material.opacity = on ? 0.9 : 0.25;
  });

  return (
    <group
      ref={group}
      position={[x, y, z]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(index);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(index);
      }}
    >
      <mesh geometry={rim} position={[0, 0, -0.01]}>
        <meshBasicMaterial color='#a57bff' transparent opacity={0.25} toneMapped={false} />
      </mesh>
      <mesh geometry={face}>
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Fan({ items, active, onHover, onSelect }) {
  const root = useRef();
  const { pointer, size } = useThree();
  const compact = size.width < 560;

  useFrame((_, dt) => {
    if (!root.current) return;
    easing.dampE(root.current.rotation, [0.1 - pointer.y * 0.12, -0.42 + pointer.x * 0.28, 0.05], 0.35, dt);
  });

  return (
    <group ref={root} scale={compact ? 0.86 : 0.92} position={[compact ? -0.7 : -0.3, compact ? -0.1 : -0.05, 0]}>
      {/* draw from the back so the front cards sit on top */}
      {items
        .map((item, index) => ({ item, index }))
        .reverse()
        .map(({ item, index }) => (
          <Card
            key={item.name}
            index={index}
            image={item.image}
            count={items.length}
            active={active}
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
    </group>
  );
}

/**
 * The hero's 3D piece: a fan of real project covers that tilts toward the
 * pointer. One card is always lifted (it cycles on its own; hover takes over),
 * and `onActive` reports which one so the page can caption it.
 */
const ShowcaseCanvas = ({ items, onActive, onSelect, eventSource }) => {
  const [hovered, setHovered] = useState(null);
  const [auto, setAuto] = useState(0);
  const active = hovered ?? auto;

  useEffect(() => {
    if (hovered !== null) return;
    const id = setInterval(() => setAuto((a) => (a + 1) % items.length), 3200);
    return () => clearInterval(id);
  }, [hovered, items.length]);

  useEffect(() => onActive?.(active), [active, onActive]);

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0, 7.2], fov: 34 }}
      gl={{ antialias: true, alpha: true }}
      eventSource={eventSource}
      eventPrefix='client'
    >
      <Suspense fallback={null}>
        <Fan items={items} active={active} onHover={setHovered} onSelect={onSelect} />
      </Suspense>
    </Canvas>
  );
};

export default ShowcaseCanvas;
