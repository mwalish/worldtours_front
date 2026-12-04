// Framer Motion setup. `m` + LazyMotion keeps the bundle small; reducedMotion="user" honours the OS setting.
import React from 'react';
import { LazyMotion, MotionConfig, domAnimation, m } from 'framer-motion';

export const ease = [0.22, 1, 0.36, 1];
export const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } };
export const stagger = (gap = 0.07) => ({ hidden: {}, show: { transition: { staggerChildren: gap } } });

export function MotionRoot({ children }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation} strict>{children}</LazyMotion>
    </MotionConfig>
  );
}

// Page enter animation
export function Page({ children, className = '' }) {
  return <m.div className={className} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}>{children}</m.div>;
}

// Fades up when scrolled into view (once)
export function Reveal({ children, className = '', delay = 0 }) {
  return <m.div className={className} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} transition={{ delay }}>{children}</m.div>;
}

// Staggered group: wrap each child in <Item>
export function Stagger({ children, className = '', gap, inView = true }) {
  const props = inView ? { whileInView: 'show', viewport: { once: true, margin: '-40px' } } : { animate: 'show' };
  return <m.div className={className} variants={stagger(gap)} initial="hidden" {...props}>{children}</m.div>;
}
export const Item = ({ children, className = '' }) => <m.div className={className} variants={fadeUp}>{children}</m.div>;
