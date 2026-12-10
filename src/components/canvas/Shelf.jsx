import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';

const BASE_H = 1.5; // tallest book; others are a touch shorter, like a real shelf
const BOARD = 0.022; // cover board thickness
const GAP = 0.012; // space between books on the shelf

// Real-ish thickness from the page count (printers use ~444 pages per inch).
const thicknessFor = (pages) => THREE.MathUtils.clamp(0.08 + (pages ?? 320) * 0.00045, 0.16, 0.32);

// Slight height variation per title, stable between visits.
const heightFor = (title) => {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return BASE_H * (0.88 + ((h % 100) / 100) * 0.12);
};

// Canvas text needs the web font; draw now and again once fonts are ready,
// re-uploading the texture so the final text is what shows.
function canvasTexture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const paint = () => {
    const ctx = c.getContext('2d');
    ctx.save(); // each paint starts from a clean state (alignment, transform, alpha)
    ctx.clearRect(0, 0, width, height);
    draw(ctx, c);
    ctx.restore();
  };
  paint();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  document.fonts?.ready.then(() => {
    paint();
    t.needsUpdate = true;
  });
  return t;
}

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
  return canvasTexture(128, 1024, (ctx, c) => {
    ctx.fillStyle = `#${color.getHexString()}`;
    ctx.fillRect(0, 0, c.width, c.height);
    // rounded-spine shading: darker toward both edges
    const shade = ctx.createLinearGradient(0, 0, c.width, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.28)');
    shade.addColorStop(0.18, 'rgba(0,0,0,0)');
    shade.addColorStop(0.55, 'rgba(255,255,255,0.06)');
    shade.addColorStop(0.82, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, c.width, c.height);
    // thin bands near the head and tail, like a printed jacket
    ctx.fillStyle = light ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, 36, c.width, 4);
    ctx.fillRect(0, c.height - 40, c.width, 4);
    ctx.fillStyle = light ? '#141018' : '#f5f1e8';
    ctx.translate(c.width / 2, 70);
    ctx.rotate(Math.PI / 2);
    ctx.textBaseline = 'middle';
    ctx.font = '700 46px Poppins, sans-serif';
    ctx.fillText(title.toUpperCase(), 0, 0, 590);
    ctx.globalAlpha = 0.7;
    ctx.font = '500 30px Poppins, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(author, 880, 0, 220);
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

// Measures each book once its cover has loaded (width follows the cover).
function useBookSizes(books) {
  const covers = useTexture(books.map((b) => b.image));
  return useMemo(
    () =>
      books.map((b, i) => {
        const tex = covers[i];
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        const H = heightFor(b.title);
        return { cover: tex, H, W: H * (tex.image.width / tex.image.height), T: thicknessFor(b.pages) };
      }),
    [books, covers],
  );
}

/**
 * One book. On the shelf it stands spine-out (turned 90°); picked, it slides
 * off the shelf and turns to show its front cover.
 */
function Book({ book, size, index, home, state, onHover, onSelect }) {
  const { cover, W, H, T } = size;
  const look = useMemo(() => {
    const color = edgeColor(cover.image);
    return { color, spine: spineTexture(color, book.title, book.author) };
  }, [cover, book.title, book.author]);

  const edgeMat = useMemo(() => {
    const t = pageEdgeTexture().clone();
    t.needsUpdate = true;
    t.repeat.set(1, 5);
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 });
  }, []);

  const root = useRef();

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const s = state.current;
    const selected = s.selected === index;
    const hovered = s.hovered === index && s.selected === null;
    const speed = s.mode === 'reduced' ? 0.04 : 1;

    if (selected) {
      // off the shelf, facing the viewer
      easing.damp3(g.position, s.pick, 0.32 * speed, dt);
      easing.dampE(g.rotation, [-0.04, -0.18, 0.02], 0.38 * speed, dt);
    } else {
      // on the shelf; the hovered one slides out toward you
      easing.damp3(
        g.position,
        [s.shelfX + home, -BASE_H / 2 + H / 2 + s.shelfY + (hovered ? 0.04 : 0), hovered ? 0.32 : 0],
        0.22 * speed,
        dt,
      );
      easing.dampE(g.rotation, [0, Math.PI / 2, 0], 0.28 * speed, dt);
    }
  });

  return (
    <group
      ref={root}
      position={[home, -BASE_H / 2 + H / 2, 0]}
      rotation={[0, Math.PI / 2, 0]}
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
      <mesh position={[0, 0, -T / 2 + BOARD / 2]}>
        <boxGeometry args={[W, H, BOARD]} />
        <meshStandardMaterial color={look.color} roughness={0.7} />
      </mesh>
      {/* page block */}
      <mesh position={[0.012, 0, 0]} material={edgeMat}>
        <boxGeometry args={[W - 0.04, H - 0.05, T - BOARD * 2]} />
      </mesh>
      {/* spine (faces the viewer while the book is on the shelf) */}
      <mesh position={[-W / 2 - 0.001, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[T, H]} />
        <meshStandardMaterial map={look.spine} roughness={0.55} />
      </mesh>
      {/* front board with the cover art */}
      <mesh position={[0, 0, T / 2 - BOARD / 2]}>
        <boxGeometry args={[W, H, BOARD]} />
        <meshStandardMaterial attach='material-0' color={look.color} />
        <meshStandardMaterial attach='material-1' color={look.color} />
        <meshStandardMaterial attach='material-2' color={look.color} />
        <meshStandardMaterial attach='material-3' color={look.color} />
        <meshStandardMaterial attach='material-4' map={cover} roughness={0.5} />
        <meshStandardMaterial attach='material-5' color={look.color} />
      </mesh>
    </group>
  );
}

function Scene({ books, state, onHover, onSelect }) {
  const sizes = useBookSizes(books);
  const { size, camera } = useThree();
  const narrow = size.width < 640;

  // spines side by side, centred on the shelf
  const { homes, width, depth } = useMemo(() => {
    let x = 0;
    const centres = sizes.map((s) => {
      const c = x + s.T / 2;
      x += s.T + GAP;
      return c;
    });
    const total = x - GAP;
    return {
      homes: centres.map((c) => c - total / 2),
      width: total,
      depth: Math.max(...sizes.map((s) => s.W)),
    };
  }, [sizes]);

  const plank = useRef();

  useFrame((_, dt) => {
    const s = state.current;
    const open = s.selected !== null;
    // the shelf slides aside so the picked book has the stage
    s.shelfX = THREE.MathUtils.damp(s.shelfX, open ? (narrow ? 0 : -1.3) : 0, 4, dt);
    s.shelfY = THREE.MathUtils.damp(s.shelfY, open && narrow ? -1.05 : 0, 4, dt);
    s.pick = narrow ? [0, 0.55, 1.6] : [0.45, 0.05, 1.2];
    if (plank.current) plank.current.position.set(s.shelfX, s.shelfY, 0);
    easing.damp3(camera.position, narrow ? [0, 0.35, 6.4] : [0, 0.3, 4.9], 0.4, dt);
    camera.lookAt(0, 0, 0);
  });

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[2.5, 4, 5]} intensity={1.15} />
      <pointLight position={[-4, 2, 3]} intensity={0.8} color='#915eff' />
      <group ref={plank}>
        {/* shelf board */}
        <mesh position={[0, -BASE_H / 2 - 0.045, 0]}>
          <boxGeometry args={[width + 0.5, 0.09, depth + 0.25]} />
          <meshStandardMaterial color='#140f24' roughness={0.7} />
        </mesh>
        {/* glowing lip along the front edge */}
        <mesh position={[0, -BASE_H / 2 - 0.01, (depth + 0.25) / 2 + 0.006]}>
          <boxGeometry args={[width + 0.5, 0.02, 0.012]} />
          <meshStandardMaterial color='#915eff' emissive='#915eff' emissiveIntensity={0.6} />
        </mesh>
      </group>
      {books.map((book, i) => (
        <Book
          key={book.slug}
          book={book}
          size={sizes[i]}
          index={i}
          home={homes[i]}
          state={state}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

/**
 * A shelf of 3D books, spine-out. `selected` (index or null) is owned by the
 * page so the HTML panel and list stay in sync with the scene.
 */
const ShelfCanvas = ({ books, selected, hovered, onHover, onSelect, onClose, active, reducedMotion }) => {
  const state = useRef({ selected: null, hovered: null, shelfX: 0, shelfY: 0, pick: [0, 0, 1.3], mode: 'full' });
  state.current.selected = selected;
  state.current.hovered = hovered;
  state.current.mode = reducedMotion ? 'reduced' : 'full';

  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0.3, 4.9], fov: 30 }}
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
