import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from 'motion/react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp } from 'lucide-react';
import { SketchDivider } from './SketchPrimitives';

gsap.registerPlugin(ScrollTrigger);

/**
 * Unified CampusLoop Motion System Tokens
 * Consistent timing, curves, and spring physics across the entire site.
 */
export const MOTION_DURATIONS = {
  micro: 0.16,
  ui: 0.24,
  page: 0.28,
  reveal: 0.54,
  hero: 0.68,
  draw: 0.78,
} as const;

export const MOTION_EASE = {
  smooth: [0.22, 1, 0.36, 1] as const,
  glass: [0.16, 1, 0.3, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
} as const;

export const MOTION_SPRINGS = {
  tactile: {
    type: 'spring' as const,
    stiffness: 380,
    damping: 30,
    mass: 0.75,
  },
  gentle: {
    type: 'spring' as const,
    stiffness: 240,
    damping: 26,
    mass: 0.85,
  },
  snappy: {
    type: 'spring' as const,
    stiffness: 440,
    damping: 32,
    mass: 0.7,
  },
} as const;

export const MOTION_VARIANTS = {
  modalOverlay: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: MOTION_DURATIONS.ui, ease: MOTION_EASE.smooth },
  },
  modalPanel: {
    initial: { opacity: 0, scale: 0.96, y: 14 },
    animate: { opacity: 1, scale: 1, y: 0 },
    exit: { opacity: 0, scale: 0.96, y: 8 },
    transition: MOTION_SPRINGS.tactile,
  },
  dropdown: {
    initial: { opacity: 0, y: -8, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -6, scale: 0.98 },
    transition: { duration: 0.2, ease: MOTION_EASE.smooth },
  },
  toast: {
    initial: { opacity: 0, y: 18, scale: 0.94 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, x: 32, scale: 0.94 },
    transition: MOTION_SPRINGS.tactile,
  },
} as const;

export const CLASSIC_EASE = MOTION_EASE.smooth;
export const CAMPUS_EASE = MOTION_EASE.smooth;
export const CLASSIC_SPRING = MOTION_SPRINGS.tactile;
export const CAMPUS_SPRING = MOTION_SPRINGS.tactile;

/**
 * Integrates smooth Lenis scrolling synchronized directly onto gsap.ticker
 * so ScrollTrigger and Lenis share one single frame-locked RAF cadence.
 * Automatically disabled when `prefers-reduced-motion` is enabled.
 */
export function SmoothScrollController() {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') return;
    const isNarrow = window.matchMedia('(max-width: 767px)').matches;
    const lenis = new Lenis({
      duration: isNarrow ? 0.8 : 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !isNarrow,
      wheelMultiplier: 0.95,
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, [prefersReduced]);

  return null;
}

/**
 * GSAP ScrollTrigger helper for fluid Liquid Glass spread reveals.
 * Animates only GPU-composited transform & opacity with strict `once: true` stability.
 */
export function useGsapSpreadReveal(containerRef: React.RefObject<HTMLElement | null>) {
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced || !containerRef.current) return;
    const ctx = gsap.context(() => {
      const targets = gsap.utils.toArray<HTMLElement>('[data-gsap-spread]');
      targets.forEach((el) => {
        gsap.fromTo(
          el,
          { y: 26, opacity: 0.92, scale: 0.992 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.72,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          },
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [containerRef, prefersReduced]);
}

/**
 * Multi-hue refractive progress bar below the floating glass navigation bar.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 34,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX, transformOrigin: '0% 50%' }}
      className="h-[2.5px] w-full bg-gradient-to-r from-[#FF719C] via-[#A78BFA] via-[#76BFFF] via-[#78DCA0] to-[#FFD83D] opacity-90"
    />
  );
}

/**
 * GPU-composited scroll parallax layer (translation only, disabled on mobile/reduced motion).
 */
export function ScrollParallaxLayer({
  children,
  offset = 24,
  className = '',
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  return (
    <motion.div
      ref={ref}
      style={prefersReduced ? undefined : { y }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Subtle chromatic ambient light cursor field beneath liquid glass panels.
 * Uses pure MotionValues + useMotionTemplate (zero React re-renders on pointermove).
 */
export function VelvetCursorField() {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const rawX = useMotionValue(-400);
  const rawY = useMotionValue(-400);
  const x = useSpring(rawX, { stiffness: 120, damping: 26, mass: 0.55 });
  const y = useSpring(rawY, { stiffness: 120, damping: 26, mass: 0.55 });
  const background = useMotionTemplate`radial-gradient(540px circle at ${x}px ${y}px, rgba(118, 191, 255, 0.14), rgba(167, 139, 250, 0.08) 38%, rgba(255, 113, 156, 0.05) 58%, transparent 74%)`;

  useEffect(() => {
    if (prefersReduced) return;
    if (typeof window === 'undefined' || !window.matchMedia('(pointer: fine)').matches) {
      return;
    }
    setEnabled(true);
    const onMove = (e: globalThis.MouseEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [prefersReduced, rawX, rawY]);

  if (!enabled || prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ background }}
      className="pointer-events-none fixed inset-0 -z-10"
    />
  );
}

/**
 * Floating Liquid Glass back-to-top button placed bottom-left so it never overlaps bottom-right toasts.
 */
export function ScrollTopFab() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          initial={{ opacity: 0, y: 12, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.92 }}
          whileHover={{ y: -2, scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          transition={MOTION_SPRINGS.tactile}
          className="fixed bottom-6 left-6 z-40 w-11 h-11 rounded-full glass-button text-[#202020] hover:bg-[#FFD83D]/75 paper-shadow-modal flex items-center justify-center transition-colors duration-200 cursor-pointer"
        >
          <ArrowUp className="w-4 h-4 stroke-[2.4]" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

/**
 * Fluid glass-pane page transition with refractive spectrum sweep.
 */
export function PageStage({ children }: { children: ReactNode }) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
      transition={{ duration: MOTION_DURATIONS.page, ease: MOTION_EASE.smooth }}
      className="relative"
    >
      {!prefersReduced && (
        <motion.div
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 0.9 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: 0.48, ease: MOTION_EASE.smooth }}
          style={{ transformOrigin: '0% 50%' }}
          className="pointer-events-none fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#FF719C] via-[#A78BFA] to-[#76BFFF] z-50"
        />
      )}
      {children}
    </motion.div>
  );
}

interface RevealBlockProps extends HTMLMotionProps<'div'> {
  children: ReactNode;
  delay?: number;
  yOffset?: number;
}

export function RevealBlock({
  children,
  delay = 0,
  yOffset = 16,
  className = '',
  ...rest
}: RevealBlockProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.06 }}
      transition={{ duration: MOTION_DURATIONS.reveal, delay, ease: MOTION_EASE.smooth }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function ClassicTextReveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div className={`overflow-hidden ${className}`}>
      <motion.div
        initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: '92%' }}
        animate={{ opacity: 1, y: '0%' }}
        transition={{ duration: 0.62, delay, ease: MOTION_EASE.smooth }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Masked word-by-word headline reveal that keeps copy 100% selectable and readable.
 */
export function WordRevealText({
  text,
  delay = 0,
  stagger = 0.045,
  inView = false,
  className = '',
}: {
  text: string;
  delay?: number;
  stagger?: number;
  inView?: boolean;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const words = text.split(' ');

  if (prefersReduced) {
    return <span className={className}>{text}</span>;
  }

  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0">
          <motion.span
            className="inline-block"
            initial={{ opacity: 0, y: '100%' }}
            {...(inView
              ? { whileInView: { opacity: 1, y: '0%' }, viewport: { once: true, amount: 0.04 } }
              : { animate: { opacity: 1, y: '0%' } })}
            transition={{
              duration: 0.52,
              delay: delay + idx * stagger,
              ease: MOTION_EASE.smooth,
            }}
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

export function ClassicHairline({
  className = '',
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  return <SketchDivider className={className} delay={delay} />;
}

export function ClassicStaggerGroup({
  children,
  className = '',
  stagger = 0.06,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.05 }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ClassicStaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      variants={{
        hidden: prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.48, ease: MOTION_EASE.smooth },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ClassicMagnetic({
  children,
  className = '',
  strength = 3.5,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 300, damping: 22 });
  const y = useSpring(rawY, { stiffness: 300, damping: 22 });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = ((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * strength;
    const dy = ((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)) * strength;
    rawX.set(dx);
    rawY.set(dy);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ x, y }}
      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/**
 * 3D Perspective Tilt + Prismatic Spotlight frame powered purely by MotionValues.
 * Triggers ZERO React re-renders during pointer movement for consistent 60 FPS tracking.
 */
export function ClassicTiltFrame({
  children,
  className = '',
  maxTilt = 2.4,
}: {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rawRX = useMotionValue(0);
  const rawRY = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const spotOpacity = useMotionValue(0);

  const rotateX = useSpring(rawRX, { stiffness: 210, damping: 24 });
  const rotateY = useSpring(rawRY, { stiffness: 210, damping: 24 });
  const smoothSpotOpacity = useSpring(spotOpacity, { stiffness: 260, damping: 28 });
  const spotlightBackground = useMotionTemplate`radial-gradient(380px circle at ${spotX}% ${spotY}%, rgba(255, 255, 255, 0.54), rgba(167, 139, 250, 0.13) 40%, rgba(118, 191, 255, 0.09) 58%, transparent 74%)`;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    rawRY.set((px - 0.5) * maxTilt * 2);
    rawRX.set((0.5 - py) * maxTilt * 2);
    spotX.set(px * 100);
    spotY.set(py * 100);
    spotOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rawRX.set(0);
    rawRY.set(0);
    spotOpacity.set(0);
  };

  return (
    <div style={{ perspective: 950 }} className={className}>
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={prefersReduced ? undefined : { rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className="relative h-full w-full rounded-[inherit]"
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-20"
          style={{
            opacity: smoothSpotOpacity,
            background: spotlightBackground,
          }}
        />
        {children}
      </motion.div>
    </div>
  );
}

export function ClassicCountUp({
  value,
  className = '',
}: {
  value: number;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const prevValueRef = useRef(prefersReduced ? value : 0);
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      prevValueRef.current = value;
      setDisplay(value);
      return;
    }
    const startValue = prevValueRef.current;
    const controls = animate(startValue, value, {
      duration: 0.72,
      ease: MOTION_EASE.smooth,
      onUpdate: (latest) => {
        const rounded = Math.round(latest);
        prevValueRef.current = rounded;
        setDisplay(rounded);
      },
      onComplete: () => {
        prevValueRef.current = value;
      },
    });
    return () => controls.stop();
  }, [value, prefersReduced]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  hoverLift?: number;
  enableTilt?: boolean;
  maxTilt?: number;
}

/**
 * Interactive Liquid Glass card with cursor-tracked prismatic spotlight and gentle 3D tilt.
 * Engineered with pure MotionValues + useMotionTemplate for zero React re-renders per mousemove.
 */
export function SpotlightCard({
  children,
  className = '',
  hoverLift = -4,
  enableTilt = true,
  maxTilt = 2.4,
}: SpotlightCardProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [finePointer, setFinePointer] = useState(false);

  const rawRX = useMotionValue(0);
  const rawRY = useMotionValue(0);
  const spotX = useMotionValue(35);
  const spotY = useMotionValue(25);
  const spotOpacity = useMotionValue(0);

  const rotateX = useSpring(rawRX, { stiffness: 230, damping: 24, mass: 0.65 });
  const rotateY = useSpring(rawRY, { stiffness: 230, damping: 24, mass: 0.65 });
  const smoothSpotOpacity = useSpring(spotOpacity, { stiffness: 280, damping: 28 });
  const spotlightBackground = useMotionTemplate`radial-gradient(360px circle at ${spotX}% ${spotY}%, rgba(255, 255, 255, 0.56), rgba(167, 139, 250, 0.14) 38%, rgba(118, 191, 255, 0.09) 58%, transparent 74%)`;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setFinePointer(window.matchMedia('(pointer: fine)').matches);
  }, []);

  const canTilt = enableTilt && finePointer && !prefersReduced;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!finePointer || prefersReduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    spotX.set(px * 100);
    spotY.set(py * 100);
    spotOpacity.set(1);
    if (canTilt) {
      rawRY.set((px - 0.5) * maxTilt * 2);
      rawRX.set((0.5 - py) * maxTilt * 2);
    }
  };

  const handleMouseLeave = () => {
    rawRX.set(0);
    rawRY.set(0);
    spotOpacity.set(0);
  };

  return (
    <div style={canTilt ? { perspective: 950 } : undefined} className={className}>
      <motion.div
        ref={ref}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        whileHover={prefersReduced ? undefined : { y: hoverLift }}
        style={canTilt ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
        transition={MOTION_SPRINGS.tactile}
        className="relative h-full w-full rounded-[inherit] will-change-transform"
      >
        {/* Dynamic Liquid Glass prismatic reflection responsive to cursor */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-20"
          style={{
            opacity: smoothSpotOpacity,
            background: spotlightBackground,
          }}
        />
        {children}
      </motion.div>
    </div>
  );
}
