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

      <motion.div
        ref={wrap}
        variants={fadeIn('up', 'spring', 0.15, 0.75)}
        className='relative mt-8 rounded-[24px] border border-white/10 bg-gradient-to-b from-tertiary/70 to-primary overflow-hidden'
      >
        <div aria-hidden className='h-[460px] sm:h-[480px] lg:h-[520px]'>
          {near && (
            <Suspense fallback={<div className='h-full grid place-items-center text-secondary text-[14px]'>Loading the shelf…</div>}>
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

        {/* details for the open book: over the shelf on wide screens, below it on phones */}
        <AnimatePresence>
          {book && (
            <motion.aside
              key={book.slug}
              role='dialog'
              aria-label={`${book.title} by ${book.author}`}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0, transition: { delay: reduced ? 0 : 0.6, duration: 0.4 } }}
              exit={{ opacity: 0, x: 24, transition: { duration: 0.2 } }}
              className='lg:absolute lg:right-6 lg:top-1/2 lg:-translate-y-1/2 lg:w-[340px] m-4 lg:m-0 rounded-2xl border border-white/10 bg-primary/85 backdrop-blur p-6'
            >
              <p className='text-[12px] uppercase tracking-[0.16em] text-[#915eff] font-semibold'>
                {[book.year, book.pages && `${book.pages} pages`].filter(Boolean).join(' · ')}
              </p>
              <h3 className='mt-2 text-white text-[24px] font-black leading-tight'>{book.title}</h3>
              <p className='mt-1 text-secondary text-[15px]'>{book.author}</p>
              {book.note && <p className='mt-4 text-white/85 text-[15px] leading-[25px]'>{book.note}</p>}
              <div className='mt-5 flex flex-wrap gap-3'>
                {book.openLibrary && (
                  <a
                    href={book.openLibrary}
                    target='_blank'
                    rel='noreferrer'
                    className='rounded-full bg-[#915eff] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#a57bff] transition-colors'
                  >
                    About this book ↗
                  </a>
                )}
                <button
                  onClick={() => setSelected(null)}
                  className='rounded-full border border-white/20 px-4 py-2 text-[13px] text-white/90 hover:border-white/50 transition-colors'
                >
                  Close <span className='text-secondary'>Esc</span>
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* the same books as buttons: keyboard, screen readers and a quick picker on phones */}
        <ul className='relative flex flex-wrap gap-2 border-t border-white/10 px-4 py-4'>
          {books.map((b, i) => (
            <li key={b.slug}>
              <button
                onClick={() => toggle(i)}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                aria-pressed={selected === i}
                className={`rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                  selected === i ? 'bg-[#915eff] text-white' : 'bg-white/[0.06] text-white/80 hover:bg-white/[0.12]'
                }`}
              >
                {b.title}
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
