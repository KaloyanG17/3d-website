import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { styles } from '../styles';
import { books as list } from '../constants/books';
import details from '../constants/books.generated.json';
import { SectionWrapper } from '../hoc';
import { fadeIn, textVariant } from '../utils/motion';

// The 3D shelf is its own chunk, loaded only when the section comes near.
const ShelfCanvas = lazy(() => import('./canvas/Shelf'));

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const books = list.map((b) => {
  const id = slug(b.title);
  return { ...b, slug: id, image: `/books/${id}.jpg`, ...(details[id] ?? {}) };
});

const Bookshelf = () => {
  const wrap = useRef(null);
  const [near, setNear] = useState(false); // mount the canvas once, when the section is close
  const [visible, setVisible] = useState(false); // render frames only while on screen
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const el = wrap.current;
    const nearObs = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '800px 0px' });
    const visObs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px 0px' });
    nearObs.observe(el);
    visObs.observe(el);
    return () => {
      nearObs.disconnect();
      visObs.disconnect();
    };
  }, []);

  useEffect(() => {
    if (selected === null) return;
    const onKey = (e) => e.key === 'Escape' && setSelected(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const book = selected !== null ? books[selected] : null;
  const toggle = (i) => setSelected((s) => (s === i ? null : i));

  return (
    <>
      <motion.div variants={textVariant()}>
        <p className={styles.sectionSubText}>What I'm reading</p>
        <h2 className={styles.sectionHeadText}>Bookshelf.</h2>
      </motion.div>
      <motion.p variants={fadeIn('', '', 0.1, 1)} className='mt-3 text-secondary text-[17px] max-w-3xl leading-[30px]'>
        Books that shaped how I work and think. Pick one off the shelf.
      </motion.p>

      {/* full-bleed blueprint sheet */}
      <motion.div
        ref={wrap}
        variants={fadeIn('up', 'spring', 0.15, 0.75)}
        className='blueprint relative mt-8 w-screen ml-[calc(50%-50vw)] border-y border-[#2f5bd3]/20 overflow-hidden'
      >
        <div className='relative h-[330px] sm:h-[340px] lg:h-[380px]'>
        {/* drawing frame and title block */}
        <div aria-hidden className='pointer-events-none absolute inset-x-3 top-3 bottom-0 sm:inset-x-5 sm:top-5 border border-[#2f5bd3]/25' />
        <p aria-hidden className='pointer-events-none absolute left-6 top-5 sm:left-9 sm:top-8 code-font text-[10px] sm:text-[11px] tracking-[0.18em] text-[#2f5bd3]/70'>
          FIG. 01 — READING LIST<span className='hidden sm:inline'> · SPINE ELEVATION</span>
        </p>
        <div
          aria-hidden
          className='pointer-events-none absolute right-3 top-3 sm:right-5 sm:top-5 hidden lg:grid grid-cols-[auto_auto] border-l border-b border-[#2f5bd3]/25 code-font text-[10px] tracking-[0.14em] text-[#2f5bd3]/70'
        >
          <span className='px-3 py-1.5 border-r border-b border-[#2f5bd3]/25'>DWG KG-SHELF-01</span>
          <span className='px-3 py-1.5 border-b border-[#2f5bd3]/25'>REV C</span>
          <span className='px-3 py-1.5 border-r border-[#2f5bd3]/25'>SCALE NTS</span>
          <span className='px-3 py-1.5'>SHEET 1/1</span>
        </div>

          {near && (
            <Suspense fallback={<div className='h-full grid place-items-center code-font text-[#2f5bd3]/70 text-[12px] tracking-[0.18em]'>DRAWING…</div>}>
              <ShelfCanvas
                books={books}
                selected={selected}
                hovered={hovered}
                onHover={setHovered}
                onSelect={toggle}
                onClose={() => setSelected(null)}
                active={visible}
                reducedMotion={reduced}
              />
            </Suspense>
          )}
        </div>

        {/* details for the open book: beside it on wide screens (opposite side), below on phones */}
        <AnimatePresence>
          {book && (
            <motion.aside
              key={book.slug}
              role='dialog'
              aria-label={`${book.title} by ${book.author}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { delay: reduced ? 0 : 0.5, duration: 0.35 } }}
              exit={{ opacity: 0, y: 12, transition: { duration: 0.2 } }}
              className={`lg:absolute lg:top-1/2 lg:-translate-y-1/2 lg:w-[330px] ${
                selected >= books.length / 2 ? 'lg:left-[7%]' : 'lg:right-[7%]'
              } mx-4 mb-4 lg:m-0 border border-[#2f5bd3]/40 bg-white/95 backdrop-blur shadow-[0_10px_30px_rgba(47,91,211,0.15)] p-5`}
            >
              <p className='code-font text-[11px] tracking-[0.16em] text-[#2f5bd3]/70'>
                {String(selected + 1).padStart(2, '0')} / {[book.year, book.pages && `${book.pages} PP`].filter(Boolean).join(' · ')}
              </p>
              <h3 className='mt-2 text-[#0b1530] text-[22px] font-black leading-tight'>{book.title}</h3>
              <p className='mt-1 text-[#2f5bd3]/75 text-[14px]'>{book.author}</p>
              {book.note && <p className='mt-3 text-[#0b1530]/80 text-[14px] leading-[23px]'>{book.note}</p>}
              <div className='mt-4 flex flex-wrap gap-2'>
                {book.openLibrary && (
                  <a
                    href={book.openLibrary}
                    target='_blank'
                    rel='noreferrer'
                    className='code-font bg-[#2f5bd3] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#2448ad] transition-colors'
                  >
                    ABOUT THIS BOOK ↗
                  </a>
                )}
                <button
                  onClick={() => setSelected(null)}
                  className='code-font border border-[#2f5bd3]/40 px-3 py-1.5 text-[12px] text-[#2f5bd3] hover:border-[#2f5bd3] transition-colors'
                >
                  CLOSE · ESC
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* the same books as buttons: keyboard, screen readers and a quick picker on phones */}
        <ul className='relative flex flex-wrap justify-center gap-2 border-t border-[#2f5bd3]/20 px-4 py-3'>
          {books.map((b, i) => (
            <li key={b.slug}>
              <button
                onClick={() => toggle(i)}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                aria-pressed={selected === i}
                className={`code-font border px-2.5 py-1 text-[11px] tracking-[0.06em] transition-colors ${
                  selected === i
                    ? 'border-[#2f5bd3] bg-[#2f5bd3] text-white'
                    : 'border-[#2f5bd3]/25 text-[#2f5bd3] hover:border-[#2f5bd3]/70'
                }`}
              >
                <span className='opacity-60'>{String(i + 1).padStart(2, '0')}</span> {b.title}
              </button>
            </li>
          ))}
        </ul>
      </motion.div>

      <p className='mt-3 text-[12px] text-secondary/70'>
        Covers from{' '}
        <a href='https://openlibrary.org' target='_blank' rel='noreferrer' className='underline hover:text-white'>
          Open Library
        </a>
        .
      </p>
    </>
  );
};

export default SectionWrapper(Bookshelf, 'books');
