import { useEffect, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

import { PORTFOLIO_REPOS } from '../constants';

// Tokens per line: [text, colour class]. Kept to facts shown elsewhere on the site.
const LINES = [
  [['// kaloyan.ts', 'c-com']],
  [['export const ', 'c-key'], ['kaloyan', 'c-var'], [' = {', 'c-pun']],
  [['  role', 'c-prop'], [': ', 'c-pun'], ['"Full-stack developer"', 'c-str'], [',', 'c-pun']],
  [['  now', 'c-prop'], [': ', 'c-pun'], ['"Web Developer @ Secure.bg"', 'c-str'], [',', 'c-pun']],
  [['  stack', 'c-prop'], [': [', 'c-pun'], ['"TypeScript"', 'c-str'], [', ', 'c-pun'], ['"React"', 'c-str'], [', ', 'c-pun'], ['"Next.js"', 'c-str'], [',', 'c-pun']],
  [['          ', 'c-pun'], ['"Node.js"', 'c-str'], [', ', 'c-pun'], ['"PHP"', 'c-str'], [', ', 'c-pun'], ['"Three.js"', 'c-str'], ['],', 'c-pun']],
  [['  builds', 'c-prop'], [': [', 'c-pun'], ['"shops"', 'c-str'], [', ', 'c-pun'], ['"dev tools"', 'c-str'], [', ', 'c-pun'], ['"3D games"', 'c-str'], ['],', 'c-pun']],
  [['  shipped', 'c-prop'], [': ', 'c-pun'], [String(PORTFOLIO_REPOS.length), 'c-num'], [', ', 'c-pun'], ['// live projects', 'c-com']],
  [['};', 'c-pun']],
];

const TOTAL = LINES.reduce((n, line) => n + line.reduce((m, [t]) => m + t.length, 0) + 1, 0);

// Renders the first `count` characters of the snippet, token colours intact.
function visibleLines(count) {
  let left = count;
  return LINES.map((line) => {
    const out = [];
    for (const [text, cls] of line) {
      if (left <= 0) break;
      out.push([text.slice(0, left), cls]);
      left -= text.length;
    }
    left -= 1; // the newline
    return out;
  });
}

/**
 * The hero's visual: a code editor typing out a short profile, tilting toward
 * the pointer. Pure HTML/CSS (no WebGL), so it's instant on any device.
 */
const CodeCard = ({ area }) => {
  const [count, setCount] = useState(0);
  const done = count >= TOTAL;
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 120, damping: 18 });
  const rotateY = useSpring(ry, { stiffness: 120, damping: 18 });

  // type the snippet once, a little after the page appears
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setCount(TOTAL);
      return;
    }
    let id;
    const start = setTimeout(() => {
      id = setInterval(() => setCount((c) => (c >= TOTAL ? (clearInterval(id), c) : c + 2)), 22);
    }, 700);
    return () => {
      clearTimeout(start);
      clearInterval(id);
    };
  }, []);

  // tilt toward the pointer anywhere in the hero
  useEffect(() => {
    const el = area?.current;
    if (!el || !window.matchMedia('(pointer: fine)').matches) return;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      ry.set(x * 14);
      rx.set(-y * 10);
    };
    const leave = () => {
      rx.set(0);
      ry.set(0);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
    };
  }, [area, rx, ry]);

  const lines = visibleLines(count);

  return (
    <div className='relative mx-auto w-full max-w-[520px]' style={{ perspective: 1200 }}>
      <motion.div
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, delay: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
        className='relative'
      >
        {/* glow behind the card */}
        <div aria-hidden className='absolute -inset-6 rounded-[36px] bg-[#915eff]/20 blur-3xl' />

        <div className='relative green-pink-gradient p-[1px] rounded-[22px] shadow-[0_30px_80px_-30px_rgba(145,94,255,0.6)]'>
          <div className='rounded-[21px] bg-[#0b0820]/95 backdrop-blur overflow-hidden'>
            {/* window chrome */}
            <div className='flex items-center gap-2 px-4 py-3 border-b border-white/[0.06]'>
              <span className='w-3 h-3 rounded-full bg-[#ff5f57]' />
              <span className='w-3 h-3 rounded-full bg-[#febc2e]' />
              <span className='w-3 h-3 rounded-full bg-[#28c840]' />
              <span className='ml-3 rounded-md bg-white/[0.06] px-3 py-1 text-[12px] text-white/70 font-mono'>kaloyan.ts</span>
            </div>

            {/* code */}
            <pre
              aria-label='Profile: full-stack developer, web developer at Secure.bg, working in TypeScript, React, Next.js, Node.js, PHP and Three.js'
              className='code-font px-5 py-5 text-[12.5px] sm:text-[14px] leading-[1.75] min-h-[290px] sm:min-h-[318px] whitespace-pre overflow-hidden'
            >
              {lines.map((line, i) => (
                <div key={i} className='flex'>
                  <span className='select-none w-7 shrink-0 text-white/20 text-right pr-4'>{i + 1}</span>
                  <span>
                    {line.map(([text, cls], j) => (
                      <span key={j} className={cls}>
                        {text}
                      </span>
                    ))}
                    {!done && i === lines.findLastIndex((l) => l.length > 0) && <span className='caret' />}
                  </span>
                </div>
              ))}
            </pre>

            {/* terminal line once typed */}
            <div className='code-font border-t border-white/[0.06] px-5 py-3 text-[12px] sm:text-[13px] text-white/60 min-h-[44px]'>
              {done && (
                <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                  <span className='text-[#38ef7d]'>$</span> npm run ship{' '}
                  <span className='text-[#38ef7d]'>✓ deployed</span> to kaloyan.vercel.app
                  <span className='caret ml-1' />
                </motion.p>
              )}
            </div>
          </div>
        </div>

        {/* floating chips */}
        <div
          className='skill-float absolute -top-5 -right-3 sm:-right-8 rounded-full border border-white/10 bg-tertiary/90 backdrop-blur px-4 py-2 text-[13px] text-white shadow-card flex items-center gap-2'
          style={{ transform: 'translateZ(40px)' }}
        >
          <span className='w-2 h-2 rounded-full bg-[#38ef7d] shadow-[0_0_10px_#38ef7d]' />
          Now at Secure.bg
        </div>
        <a
          href='#projects'
          className='skill-float absolute -bottom-7 right-4 sm:right-6 rounded-2xl border border-white/10 bg-tertiary/90 backdrop-blur px-4 py-3 shadow-card'
          style={{ animationDelay: '-2.2s', transform: 'translateZ(50px)' }}
        >
          <span className='block text-[22px] font-black text-white leading-none'>
            {String(PORTFOLIO_REPOS.length).padStart(2, '0')}
          </span>
          <span className='text-[12px] text-secondary'>live projects ↓</span>
        </a>
      </motion.div>
    </div>
  );
};

export default CodeCard;
