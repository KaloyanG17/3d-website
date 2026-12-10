import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';

import { ShowcaseCanvas } from './canvas';
import { github } from '../assets';
import { GITHUB_USER, LAB_URL, PORTFOLIO_REPOS, projectOverrides } from '../constants';

// What I build, cycling in the headline.
const WORDS = ['full-stack products', 'online shops', 'developer tools', '3D games', 'interactive worlds'];

// Skills scrolling along the bottom of the hero.
const MARQUEE = [
  'TypeScript', 'React', 'Next.js', 'Node.js', 'PHP', 'PostgreSQL', 'MySQL', 'Supabase',
  'Stripe', 'NestJS', 'Vue', 'Nuxt', 'Tailwind CSS', 'Three.js', 'REST APIs', 'WebSockets', 'Vercel',
];

// The covers in the 3D fan, front to back.
const SHOWCASE = ['hexbound', 'kokolina', 'pdf-studio', 'shiplog', 'iphonePorfolio'].map((repo) => ({
  repo,
  ...projectOverrides[repo],
}));

// All words share one grid cell; CSS cross-fades the active one in. Sturdier
// than mount/unmount animations, and the widest word sets the width.
const RotatingWord = () => {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600);
    return () => clearInterval(id);
  }, []);
  return (
    <span className='inline-grid align-bottom'>
      {WORDS.map((word, n) => (
        <span
          key={word}
          className={`rotating-word col-start-1 row-start-1 whitespace-nowrap hero-gradient-text ${
            n === i ? 'is-active' : n === (i - 1 + WORDS.length) % WORDS.length ? 'is-leaving' : ''
          }`}
        >
          {word}
        </span>
      ))}
    </span>
  );
};

const Hero = () => {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const onActive = useCallback((i) => setActive(i), []);
  const onSelect = useCallback(() => document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' }), []);

  // spotlight that follows the pointer across the hero
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', `${e.clientX - r.left}px`);
    ref.current.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  // leaving the hero: copy lifts and fades, the 3D fan eases back
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  const fanScale = useTransform(scrollYProgress, [0, 1], [1, 0.88]);
  const fanY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const fanOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.1]);

  const shown = SHOWCASE[active] ?? SHOWCASE[0];

  return (
    <section
      ref={ref}
      onPointerMove={onMove}
      className='hero-stage relative w-full min-h-screen overflow-hidden flex flex-col'
    >
      {/* background: dotted grid, two glows, and a spotlight under the pointer */}
      <div aria-hidden className='absolute inset-0 hero-grid' />
      <div aria-hidden className='absolute -top-40 -left-40 w-[620px] h-[620px] rounded-full bg-[#915eff]/25 blur-[140px]' />
      <div aria-hidden className='absolute top-1/3 -right-48 w-[560px] h-[560px] rounded-full bg-[#00cea8]/10 blur-[150px]' />
      <div aria-hidden className='absolute inset-0 hero-spotlight' />

      <div className='relative flex-1 w-full max-w-7xl mx-auto sm:px-16 px-6 pt-28 sm:pt-32 pb-8 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] gap-6 lg:gap-4 items-center'>
        <motion.div style={{ y: copyY, opacity: copyOpacity }} className='relative z-10'>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className='inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur px-4 py-1.5 text-[13px] text-white/85'
          >
            <span className='relative flex h-2 w-2'>
              <span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-[#38ef7d] opacity-60' />
              <span className='relative inline-flex h-2 w-2 rounded-full bg-[#38ef7d]' />
            </span>
            Kaloyan Gaydarov · Full-stack developer at Secure.bg
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.2, 0.8, 0.2, 1] }}
            className='mt-6 text-white font-black tracking-[-0.03em] leading-[1.02] text-[34px] xs:text-[44px] sm:text-[64px] lg:text-[72px]'
          >
            <span className='sr-only'>I build full-stack products, online shops, developer tools, 3D games and interactive worlds for the web.</span>
            <span aria-hidden>
              I build
              <br />
              <RotatingWord />
              <br />
              for the web<span className='text-[#915eff]'>.</span>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25 }}
            className='mt-6 max-w-xl text-secondary text-[16px] sm:text-[18px] leading-[1.65]'
          >
            I'm Kaloyan, a full-stack developer working in TypeScript, React, Next.js, Node.js and PHP. I take products
            from the database and Stripe checkout to the last pixel of the interface, and I like adding real-time 3D
            with Three.js.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className='mt-8 flex flex-wrap items-center gap-3'
          >
            <a
              href='#projects'
              className='group rounded-full bg-[#915eff] px-6 py-3.5 text-[15px] font-semibold text-white shadow-[0_10px_40px_-10px_#915eff] hover:bg-[#a57bff] transition-colors'
            >
              See my projects <span className='inline-block transition-transform group-hover:translate-y-0.5'>↓</span>
            </a>
            <a
              href='#contact'
              className='rounded-full border border-white/20 bg-white/[0.03] backdrop-blur px-6 py-3.5 text-[15px] font-medium text-white hover:border-white/50 transition-colors'
            >
              Get in touch
            </a>
            <a
              href={`https://github.com/${GITHUB_USER}`}
              target='_blank'
              rel='noreferrer'
              aria-label='GitHub profile'
              className='grid place-items-center w-12 h-12 rounded-full border border-white/20 bg-white/[0.03] hover:border-white/50 transition-colors'
            >
              <img src={github} alt='' className='w-5 h-5' />
            </a>
            <a href={LAB_URL} className='ml-1 text-[15px] font-medium text-white/80 hover:text-white transition-colors'>
              Visit the Lab <span className='text-[#ff3b1f]'>→</span>
            </a>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className='mt-10 flex flex-wrap gap-x-8 gap-y-3'
          >
            {[
              [String(PORTFOLIO_REPOS.length).padStart(2, '0'), 'live projects'],
              ['BSc', 'Computer Science, Exeter'],
              ['2025', 'at Secure.bg'],
            ].map(([v, l]) => (
              <div key={l} className='flex items-baseline gap-2'>
                <dt className='text-white text-[22px] font-black'>{v}</dt>
                <dd className='text-secondary text-[14px]'>{l}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <motion.div
          style={{ scale: fanScale, y: fanY, opacity: fanOpacity }}
          className='relative h-[300px] xs:h-[360px] sm:h-[440px] lg:h-[560px] -mx-6 sm:mx-0'
        >
          <ShowcaseCanvas items={SHOWCASE} onActive={onActive} onSelect={onSelect} eventSource={ref} />
          <div className='pointer-events-none absolute bottom-1 left-6 sm:left-2 right-6 flex items-center justify-between text-[13px]'>
            <AnimatePresence mode='wait'>
              <motion.p
                key={shown.name}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3 }}
                className='text-white/85'
              >
                <span className='text-secondary'>{shown.kind} ·</span> {shown.name}
              </motion.p>
            </AnimatePresence>
            <span className='hidden sm:inline text-secondary/80'>Hover a card · click to see projects</span>
          </div>
        </motion.div>
      </div>

      {/* skills marquee */}
      <div className='relative border-y border-white/[0.07] bg-white/[0.015] py-4 marquee-mask'>
        <div className='marquee-track flex w-max gap-10 text-[15px] font-medium text-white/55'>
          {[...MARQUEE, ...MARQUEE].map((s, i) => (
            <span key={`${s}-${i}`} className='flex items-center gap-10 whitespace-nowrap' aria-hidden={i >= MARQUEE.length}>
              {s}
              <span className='w-1.5 h-1.5 rounded-full bg-[#915eff]/70' />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Hero;
