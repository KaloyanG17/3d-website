import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';

// Canvas text needs the web font; draw now, and again once fonts are ready,
// re-uploading the texture so the final text is what shows.
function canvasTexture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const paint = () => {
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    draw(ctx, c);
  };
  paint();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  document.fonts?.ready.then(() => {
    paint();
    t.needsUpdate = true;
  });
  return t;
}

const H = 1.5; // book height in world units; width follows the cover's aspect
const PAGES = 6; // loose pages that flip when a book opens
const BOARD = 0.022; // cover board thickness

// Real-ish thickness from the page count (printers use ~444 pages per inch).
const thicknessFor = (pages) => THREE.MathUtils.clamp(0.07 + (pages ?? 320) * 0.00042, 0.14, 0.3);

// Average colour of the cover's left edge: the spine is printed in it.
function edgeColor(image) {
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.drawImage(image, 0, 0, Math.max(2, image.width * 0.05), image.height, 0, 0, 8, 64);
  const d = ctx.getImageData(0, 0, 8, 64).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return new THREE.Color(r / n / 255, g / n / 255, b / n / 255);
}

// Spine: the edge colour with the title and author printed top to bottom.
function spineTexture(color, title, author) {
  const light = color.r * 0.299 + color.g * 0.587 + color.b * 0.114 > 0.6;
  const t = canvasTexture(96, 960, (ctx, c) => {
    ctx.fillStyle = `#${color.getHexString()}`;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = light ? '#111' : '#f5f1e8';
    ctx.translate(c.width / 2, 40);
    ctx.rotate(Math.PI / 2);
    ctx.textBaseline = 'middle';
    ctx.font = '700 40px Poppins, sans-serif';
    ctx.fillText(title.toUpperCase(), 0, 0, 640);
    ctx.globalAlpha = 0.75;
    ctx.font = '500 28px Poppins, sans-serif';
    ctx.fillText(author, 690, 0, 220);
  });
  t.anisotropy = 8;
  return t;
}

// Title page shown on the right once the book is open.
function titlePageTexture(title, author, accent) {
  return canvasTexture(512, 768, (ctx, c) => {
    ctx.fillStyle = '#e8e1d3';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = `#${accent.getHexString()}`;
    ctx.fillRect(c.width / 2 - 28, 250, 56, 4);
    ctx.fillStyle = '#1a1622';
    ctx.textAlign = 'center';
    ctx.font = '700 40px Poppins, sans-serif';
    // wrap the title onto up to three lines
    const lines = [];
    let line = '';
    for (const w of title.split(' ')) {
      const next = line ? `${line} ${w}` : w;
      if (ctx.measureText(next).width > 400 && line) {
        lines.push(line);
        line = w;
      } else line = next;
    }
    lines.push(line);
    lines.slice(0, 3).forEach((l, i) => ctx.fillText(l, c.width / 2, 320 + i * 50));
    ctx.globalAlpha = 0.65;
    ctx.font = '500 26px Poppins, sans-serif';
    ctx.fillText(author, c.width / 2, 320 + Math.min(lines.length, 3) * 50 + 40);
  });
}

// Fine horizontal lines for the page edges.
let pageEdge;
function pageEdgeTexture() {
  if (pageEdge) return pageEdge;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e6dfd0';
  ctx.fillRect(0, 0, 4, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 ? 'rgba(120,110,95,0.10)' : 'rgba(120,110,95,0.18)';
    ctx.fillRect(0, y, 4, 1);
  }
  pageEdge = new THREE.CanvasTexture(c);
  pageEdge.wrapS = pageEdge.wrapT = THREE.RepeatWrapping;
  return pageEdge;
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);

function Book({ book, index, slot, state, onHover, onSelect }) {
  const cover = useTexture(book.image);
  cover.colorSpace = THREE.SRGBColorSpace;
  cover.anisotropy = 8;
  const W = H * (cover.image.width / cover.image.height);
  const T = thicknessFor(book.pages);

  const look = useMemo(() => {
    const color = edgeColor(cover.image);
    return {
      color,
      spine: spineTexture(color, book.title, book.author),
      inside: color.clone().lerp(new THREE.Color('#e9e2d4'), 0.4),
      titlePage: titlePageTexture(book.title, book.author, color),
    };
  }, [cover, book.title, book.author]);

  const root = useRef();
  const coverHinge = useRef();
  const pages = useRef([]);
  const progress = useRef({ open: 0 });
  const refreshed = useRef(false);

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const { mode } = state.current;
    const selected = state.current.selected === index;
    const hovered = state.current.hovered === index && state.current.selected === null;
    const someoneOpen = state.current.selected !== null && !selected;

    const [x, y, z, ry] = slot;
    const target = selected
      ? [state.current.openX, 0.1, 1.5, 0]
      : [x, y + (hovered ? 0.14 : 0) - (someoneOpen ? 5 : 0), z + (hovered ? 0.45 : 0) - (someoneOpen ? 1.2 : 0), ry];
    easing.damp3(g.position, [target[0], target[1], target[2]], selected ? 0.35 : 0.22, dt);
    easing.dampE(g.rotation, [0, hovered ? ry * 0.4 : target[3], 0], 0.3, dt);

    // open after the book has travelled most of the way to the front
    const arrived = selected && g.position.z > 1.2;
    if (selected && !refreshed.current) {
      // re-upload the printed title page the first time this book opens
      look.titlePage.needsUpdate = true;
      refreshed.current = true;
    }
    easing.damp(progress.current, 'open', arrived ? 1 : 0, mode === 'reduced' ? 0.05 : 0.55, dt);
    const o = progress.current.open;
    if (coverHinge.current) coverHinge.current.rotation.y = -ease(clamp01(o * 1.8)) * Math.PI * 0.96;
    pages.current.forEach((p, k) => {
      if (!p) return;
      // pages follow the cover one after another; the last two stay on the right
      const flip = k < PAGES - 2 ? ease(clamp01((o - 0.3 - k * 0.1) / 0.3)) : 0;
      p.rotation.y = -flip * Math.PI * (0.93 - k * 0.012);
    });
  });

  const edgeMat = useMemo(() => {
    const t = pageEdgeTexture().clone();
    t.needsUpdate = true;
    t.repeat.set(1, 4);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  }, []);

  return (
    <group
      ref={root}
      position={[slot[0], slot[1], slot[2]]}
      rotation={[0, slot[3], 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(index);
      }}
      onPointerOut={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(index);
      }}
    >
      {/* back board */}
      <mesh position={[0, 0, -T / 2 + BOARD / 2]} castShadow>
        <boxGeometry args={[W, H, BOARD]} />
        <meshStandardMaterial color={look.color} roughness={0.7} />
      </mesh>
      {/* page block */}
      <mesh position={[0.01, 0, -0.011]} material={edgeMat}>
        <boxGeometry args={[W - 0.04, H - 0.05, T - BOARD * 2 - 0.022]} />
      </mesh>
      {/* spine */}
      <mesh position={[-W / 2 - BOARD / 2 + 0.001, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[T, H]} />
        <meshStandardMaterial map={look.spine} roughness={0.6} />
      </mesh>
      {/* loose pages, hinged at the spine */}
      {Array.from({ length: PAGES }, (_, k) => (
        <group key={k} ref={(el) => (pages.current[k] = el)} position={[-W / 2 + 0.01, 0, T / 2 - BOARD - 0.019 + (PAGES - 1 - k) * 0.003]}>
          <mesh position={[(W - 0.05) / 2, 0, 0]}>
            <planeGeometry args={[W - 0.05, H - 0.06]} />
            {k === PAGES - 2 ? (
              <meshStandardMaterial map={look.titlePage} roughness={0.95} side={THREE.DoubleSide} />
            ) : (
              <meshStandardMaterial color={k % 2 ? '#e8e1d3' : '#ded6c6'} roughness={0.95} side={THREE.DoubleSide} />
            )}
          </mesh>
        </group>
      ))}
      {/* front cover, hinged at the spine */}
      <group ref={coverHinge} position={[-W / 2, 0, T / 2 - BOARD / 2]}>
        <mesh position={[W / 2, 0, 0]}>
          <boxGeometry args={[W, H, BOARD]} />
          {/* +x, -x, +y, -y, +z (cover art), -z (inside) */}
          <meshStandardMaterial attach='material-0' color={look.color} />
          <meshStandardMaterial attach='material-1' color={look.color} />
          <meshStandardMaterial attach='material-2' color={look.color} />
          <meshStandardMaterial attach='material-3' color={look.color} />
          <meshStandardMaterial attach='material-4' map={cover} roughness={0.55} />
          <meshStandardMaterial attach='material-5' color={look.inside} roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

// Lays the books out as one angled row on wide screens, two rows on narrow ones.
function useSlots(count) {
  const { size } = useThree();
  return useMemo(() => {
    const narrow = size.width < 640;
    if (!narrow) {
      const gap = 1.42;
      return Array.from({ length: count }, (_, i) => [(i - (count - 1) / 2) * gap, 0, 0, 0.42]);
    }
    const perRow = Math.ceil(count / 2);
    return Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / perRow);
      const col = i % perRow;
      return [(col - (perRow - 1) / 2) * 1.15, row === 0 ? 0.95 : -0.95, row === 0 ? -0.4 : 0.4, 0.35];
    });
  }, [count, size.width]);
}

function Scene({ books, state, onHover, onSelect }) {
  const slots = useSlots(books.length);
  const { size, camera } = useThree();
  const narrow = size.width < 640;
  state.current.openX = narrow ? 0.5 : -0.35;

  useFrame((_, dt) => {
    easing.damp3(camera.position, narrow ? [0, 0.2, 9.5] : [0, 0.35, 7.6], 0.4, dt);
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight intensity={0.45} />
      <directionalLight position={[3, 5, 6]} intensity={1.05} />
      <pointLight position={[-5, 2, 3]} intensity={0.9} color='#915eff' />
      {books.map((book, i) => (
        <Book key={book.slug} book={book} index={i} slot={slots[i]} state={state} onHover={onHover} onSelect={onSelect} />
      ))}
    </>
  );
}

/**
 * A Stripe Press-style row of 3D books. `selected` (index or null) is owned
 * by the page so the HTML panel and list stay in sync with the 3D scene.
 */
const ShelfCanvas = ({ books, selected, hovered, onHover, onSelect, onClose, active, reducedMotion }) => {
  const state = useRef({ selected: null, hovered: null, openX: -1.2, mode: 'full' });
  state.current.selected = selected;
  state.current.hovered = hovered;
  state.current.mode = reducedMotion ? 'reduced' : 'full';

  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0.35, 7.6], fov: 30 }}
      gl={{ antialias: true, alpha: true }}
      onPointerMissed={onClose}
      style={{ cursor: hovered !== null && selected === null ? 'pointer' : 'auto' }}
    >
      <Suspense fallback={null}>
        <Scene books={books} state={state} onHover={onHover} onSelect={onSelect} />
      </Suspense>
    </Canvas>
  );
};

export default ShelfCanvas;
