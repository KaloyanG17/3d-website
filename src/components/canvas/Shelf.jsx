import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { easing } from 'maath';
import * as THREE from 'three';

// Blueprint palette: navy paper, pale-blue ink.
export const PAPER = '#0b1c38';
const INK = '#cfe2ff';
const FONT = '"JetBrains Mono", ui-monospace, monospace';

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

// Spine drawn like a technical sketch: outline bands and the title, no fill.
function spineTexture(title, author) {
  return canvasTexture(128, 1024, (ctx, c) => {
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 40, c.width - 36, 3);
    ctx.strokeRect(18, c.height - 44, c.width - 36, 3);
    ctx.globalAlpha = 1;
    ctx.fillStyle = INK;
    ctx.translate(c.width / 2, 74);
    ctx.rotate(Math.PI / 2);
    ctx.textBaseline = 'middle';
    ctx.font = `600 40px ${FONT}`;
    ctx.fillText(title.toUpperCase(), 0, 0, 600);
    ctx.globalAlpha = 0.6;
    ctx.font = `400 28px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(author, 876, 0, 230);
  });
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
 * One book as a wireframe. On the shelf it stands spine-out; picked, it comes
 * forward and turns to show its real cover, the only colour in the drawing.
 */
function Book({ book, size, index, home, labelW, state, onHover, onSelect }) {
  const { cover, W, H, T } = size;
  const spine = useMemo(() => spineTexture(book.title, book.author), [book.title, book.author]);
  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, T)), [W, H, T]);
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
  const lineMat = useRef();
  const coverMat = useRef();
  const fillMat = useRef();

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const s = state.current;
    const selected = s.selected === index;
    const other = s.selected !== null && !selected;
    const hovered = s.hovered === index && s.selected === null;
    const speed = s.mode === 'reduced' ? 0.04 : 1;

    if (selected) {
      easing.damp3(g.position, s.pick, 0.3 * speed, dt);
      easing.dampE(g.rotation, [-0.04, s.pickTurn, 0.02], 0.36 * speed, dt);
    } else {
      easing.damp3(g.position, [home, -BASE_H / 2 + H / 2 + (hovered ? 0.04 : 0), hovered ? 0.3 : 0], 0.22 * speed, dt);
      easing.dampE(g.rotation, [0, Math.PI / 2, 0], 0.28 * speed, dt);
    }
    easing.damp(lineMat.current, 'opacity', other ? 0.25 : hovered || selected ? 1 : 0.75, 0.2, dt);
    easing.damp(coverMat.current, 'opacity', selected ? 1 : 0, 0.3, dt);
    easing.damp(fillMat.current, 'opacity', other ? 0.6 : 0.92, 0.2, dt);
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
        {/* paper-coloured body so hidden lines stay hidden */}
        <mesh>
          <boxGeometry args={[W, H, T]} />
          <meshBasicMaterial ref={fillMat} color={PAPER} transparent polygonOffset polygonOffsetFactor={1} polygonOffsetUnits={1} />
        </mesh>
        <lineSegments geometry={edges}>
          <lineBasicMaterial ref={lineMat} color={INK} transparent />
        </lineSegments>
        {/* page block hint on the fore-edge */}
        <lineSegments
          geometry={useMemo(
            () =>
              segments([-W / 2 + 0.03, -H / 2 + 0.03, T / 2 - 0.02, -W / 2 + 0.03, H / 2 - 0.03, T / 2 - 0.02]),
            [W, H, T],
          )}
        >
          <lineBasicMaterial color={INK} transparent opacity={0.25} />
        </lineSegments>
        {/* spine (faces the viewer while the book is on the shelf) */}
        <mesh position={[-W / 2 - 0.002, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <planeGeometry args={[T, H]} />
          <meshBasicMaterial map={spine} transparent />
        </mesh>
        {/* the real cover, faded in when picked */}
        <mesh position={[0, 0, T / 2 + 0.002]}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial ref={coverMat} map={cover} transparent opacity={0} toneMapped={false} />
        </mesh>
      </group>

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
 * The bookshelf as a blueprint drawing. `selected` (index or null) is owned by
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
