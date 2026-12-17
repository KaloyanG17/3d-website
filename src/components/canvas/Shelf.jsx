import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';

// Drawing palette: white paper, blue ink. The books themselves are real.
const INK = '#2f5bd3';
const FONT = '"JetBrains Mono", ui-monospace, monospace';

const BOARD = 0.022; // cover board thickness
const BASE_H = 1.5; // tallest book; others are a touch shorter, like a real shelf
const FOV = 18; // long lens: close to a flat elevation drawing
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

// Real-ish thickness from the page count (printers use ~444 pages per inch).
const thicknessFor = (pages) => THREE.MathUtils.clamp(0.08 + (pages ?? 320) * 0.00045, 0.16, 0.32);

// Slight height variation per title, stable between visits.
const heightFor = (title) => {
  let h = 0;
  for (const ch of title) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return BASE_H * (0.88 + ((h % 100) / 100) * 0.12);
};

// Canvas text needs the web font; draw now and again once fonts are ready.
function canvasTexture(width, height, draw) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const paint = () => {
    const ctx = c.getContext('2d');
    ctx.save();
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

// A line of mono text on a transparent plane; returns the texture and its aspect.
function label(text, { size = 40, weight = 500, align = 'left', color = INK } = {}) {
  const h = Math.round(size * 1.6);
  const w = Math.max(64, Math.round(text.length * size * 0.62 + size));
  const tex = canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    ctx.fillText(text, align === 'left' ? size * 0.3 : align === 'right' ? w - size * 0.3 : w / 2, h / 2);
  });
  return { tex, aspect: w / h };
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
    const shade = ctx.createLinearGradient(0, 0, c.width, 0);
    shade.addColorStop(0, 'rgba(0,0,0,0.28)');
    shade.addColorStop(0.18, 'rgba(0,0,0,0)');
    shade.addColorStop(0.55, 'rgba(255,255,255,0.06)');
    shade.addColorStop(0.82, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, c.width, c.height);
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
  ctx.fillStyle = '#ece6d8';
  ctx.fillRect(0, 0, 4, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 ? 'rgba(120,110,95,0.10)' : 'rgba(120,110,95,0.18)';
    ctx.fillRect(0, y, 4, 1);
  }
  pageEdge = new THREE.CanvasTexture(c);
  pageEdge.wrapS = pageEdge.wrapT = THREE.RepeatWrapping;
  return pageEdge;
}

// Soft drop shadow, shared by every book: a blurred rectangle.
let shadowTex;
function shadowTexture() {
  if (shadowTex) return shadowTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.filter = 'blur(14px)';
  ctx.fillStyle = 'rgba(11,21,48,0.55)';
  ctx.fillRect(30, 30, 68, 452);
  shadowTex = new THREE.CanvasTexture(c);
  return shadowTex;
}

// Plain line segments from a flat [x1,y1,z1,x2,y2,z2,...] list.
function segments(points) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return g;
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
 * One real book on the drawing. On the shelf it stands spine-out; picked, it
 * comes forward and turns to show its front cover.
 */
function Book({ book, size, index, home, labelW, state, onHover, onSelect }) {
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
  const num = String(index + 1).padStart(2, '0');
  const tag = useMemo(() => {
    const wide = labelW > 0.9;
    const max = Math.floor((labelW * 0.92) / 0.039); // characters that fit under this book
    const title = book.title.toUpperCase();
    return {
      num: label(num, { size: 34, weight: 600, align: 'center' }),
      title: wide && label(title.length > max ? `${title.slice(0, max - 1)}…` : title, { size: 28, weight: 500, align: 'center' }),
      meta: wide && label(`${book.pages ?? '—'} PP · ${book.year ?? ''}`, { size: 28, align: 'center' }),
    };
  }, [num, book.title, book.pages, book.year, labelW]);

  const root = useRef();
  const shadowMat = useRef();

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const s = state.current;
    const selected = s.selected === index;
    const hovered = s.hovered === index && s.selected === null;
    const speed = s.mode === 'reduced' ? 0.04 : 1;

    if (selected) {
      easing.damp3(g.position, s.pick, 0.3 * speed, dt);
      easing.dampE(g.rotation, [-0.04, s.pickTurn, 0.02], 0.36 * speed, dt);
    } else {
      easing.damp3(g.position, [home, -BASE_H / 2 + H / 2 + (hovered ? 0.04 : 0), hovered ? 0.3 : 0], 0.22 * speed, dt);
      easing.dampE(g.rotation, [0, Math.PI / 2, 0], 0.28 * speed, dt);
    }
    easing.damp(shadowMat.current, 'opacity', selected ? 0 : hovered ? 0.6 : 1, 0.2, dt);
  });

  const select = (e) => {
    e.stopPropagation();
    onSelect(index);
  };

  return (
    <>
      <group
        ref={root}
        position={[home, -BASE_H / 2 + H / 2, 0]}
        rotation={[0, Math.PI / 2, 0]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(index);
        }}
        onPointerOut={() => onHover(null)}
        onClick={select}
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

      {/* drop shadow on the paper behind the book, fades while it is picked */}
      <mesh position={[home + 0.05, -BASE_H / 2 + H / 2 - 0.03, -W / 2 - 0.05]} renderOrder={-1}>
        <planeGeometry args={[(T + 0.2) * 1.15, H * 1.12]} />
        <meshBasicMaterial ref={shadowMat} map={shadowTexture()} transparent depthWrite={false} />
      </mesh>

      {/* callout under the shelf: leader line, number and title */}
      <group position={[home, -BASE_H / 2 - 0.12, 0]} onClick={select}>
        <lineSegments geometry={useMemo(() => segments([0, 0.1, 0, 0, -0.06, 0]), [])}>
          <lineBasicMaterial color={INK} transparent opacity={0.5} />
        </lineSegments>
        <mesh position={[0, -0.14, 0]}>
          <planeGeometry args={[0.14 * tag.num.aspect, 0.14]} />
          <meshBasicMaterial map={tag.num.tex} transparent toneMapped={false} />
        </mesh>
        {tag.title && (
          <mesh position={[0, -0.27, 0]}>
            <planeGeometry args={[0.1 * tag.title.aspect, 0.1]} />
            <meshBasicMaterial map={tag.title.tex} transparent opacity={0.85} toneMapped={false} />
          </mesh>
        )}
        {tag.meta && (
          <mesh position={[0, -0.37, 0]}>
            <planeGeometry args={[0.09 * tag.meta.aspect, 0.09]} />
            <meshBasicMaterial map={tag.meta.tex} transparent opacity={0.5} toneMapped={false} />
          </mesh>
        )}
      </group>
    </>
  );
}

/** Shelf board across the whole drawing, with section hatching under it. */
function Shelf({ span }) {
  const geo = useMemo(() => {
    const y = -BASE_H / 2;
    const d = 0.07; // board depth in the drawing
    const p = [-span, y, 0, span, y, 0, -span, y - d, 0, span, y - d, 0];
    for (let x = -span; x < span; x += 0.06) p.push(x, y - d, 0, x + d, y, 0);
    return segments(p);
  }, [span]);
  return (
    <lineSegments geometry={geo} position={[0, 0, 0.2]}>
      <lineBasicMaterial color={INK} transparent opacity={0.45} />
    </lineSegments>
  );
}

/** Overall dimension above the books: |<—— 6 VOLUMES · 2,045 PP ——>| */
function Dimension({ from, to, text }) {
  const y = BASE_H / 2 + 0.16;
  const t = useMemo(() => label(text, { size: 30, align: 'center' }), [text]);
  const w = 0.12 * t.aspect;
  const geo = useMemo(() => {
    const gap = w / 2 + 0.04;
    const mid = (from + to) / 2;
    const a = 0.04;
    return segments([
      from, y - 0.07, 0, from, y + 0.07, 0,
      to, y - 0.07, 0, to, y + 0.07, 0,
      from, y, 0, mid - gap, y, 0,
      mid + gap, y, 0, to, y, 0,
      from, y, 0, from + a, y + a * 0.6, 0,
      from, y, 0, from + a, y - a * 0.6, 0,
      to, y, 0, to - a, y + a * 0.6, 0,
      to, y, 0, to - a, y - a * 0.6, 0,
    ]);
  }, [from, to, y, w]);
  return (
    <group>
      <lineSegments geometry={geo}>
        <lineBasicMaterial color={INK} transparent opacity={0.5} />
      </lineSegments>
      <mesh position={[(from + to) / 2, y, 0]}>
        <planeGeometry args={[w, 0.12]} />
        <meshBasicMaterial map={t.tex} transparent opacity={0.75} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Scene({ books, state, onHover, onSelect }) {
  const sizes = useBookSizes(books);
  const { size, camera } = useThree();
  const narrow = size.width < 640;
  const aspect = size.width / size.height;

  // Fit the drawing's height, then spread the books across the width.
  const layout = useMemo(() => {
    const thick = sizes.reduce((a, s) => a + s.T, 0);
    let dist = (BASE_H + 1.3) / (2 * TAN);
    const minSpan = thick + sizes.length * 0.16; // books close together
    dist = Math.max(dist, (minSpan * 1.12) / (2 * TAN * aspect));
    const visW = 2 * TAN * dist * aspect;
    const step = THREE.MathUtils.clamp((visW * (narrow ? 0.86 : 0.74)) / sizes.length, 0.36, 1.45);
    const homes = sizes.map((_, i) => (i - (sizes.length - 1) / 2) * step);
    return { dist, visW, step, homes };
  }, [sizes, aspect, narrow]);

  const pages = books.reduce((a, b) => a + (b.pages ?? 0), 0);

  useFrame((_, dt) => {
    const s = state.current;
    if (s.selected !== null) {
      const x = layout.homes[s.selected];
      // picked: forward and toward the middle, turned to face the viewer
      s.pick = narrow ? [0, 0.02, 1.2] : [x * 0.55, 0.02, 0.95];
      s.pickTurn = narrow ? 0 : x > 0 ? 0.22 : -0.22;
    }
    easing.damp3(camera.position, [0, 0.05, layout.dist], 0.4, dt);
    camera.lookAt(0, -0.02, 0);
  });

  const first = layout.homes[0] - sizes[0].T / 2;
  const last = layout.homes[layout.homes.length - 1] + sizes[sizes.length - 1].T / 2;

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[2.5, 4, 6]} intensity={0.95} />
      <directionalLight position={[-3, 1, 4]} intensity={0.3} />
      <Shelf span={layout.visW} />
      <Dimension from={first} to={last} text={`${books.length} VOLUMES · ${pages.toLocaleString('en')} PP`} />
      {books.map((book, i) => (
        <Book
          key={book.slug}
          book={book}
          size={sizes[i]}
          index={i}
          home={layout.homes[i]}
          labelW={layout.step}
          state={state}
          onHover={onHover}
          onSelect={onSelect}
        />
      ))}
    </>
  );
}

/**
 * The bookshelf on a technical drawing. `selected` (index or null) is owned by
 * the page so the HTML panel and list stay in sync with the scene.
 */
const ShelfCanvas = ({ books, selected, hovered, onHover, onSelect, onClose, active, reducedMotion }) => {
  const state = useRef({ selected: null, hovered: null, pick: [0, 0, 1], pickTurn: 0, mode: 'full' });
  state.current.selected = selected;
  state.current.hovered = hovered;
  state.current.mode = reducedMotion ? 'reduced' : 'full';

  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0.12, 5], fov: FOV }}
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
