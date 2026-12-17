import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const SKETCH_EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Custom hand-drawn CampusLoop logo mark with progressive multi-hue SVG stroke animation.
 */
export function SketchLogoMark({
  className = 'w-9 h-9',
  animateDraw = false,
}: {
  className?: string;
  animateDraw?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animateDraw && !prefersReduced;

  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Rough architectural square frame with corner overshoots */}
      <motion.path
        d="M6 9 C15 7.8, 28 8.6, 38 7.6 M36.5 6 C37.4 17, 36.2 28, 37.2 38 M39 36.5 C27 37.6, 16 36.8, 6 37.5 M7.8 39 C7.1 27, 8.2 16, 7.2 6"
        stroke="#202020"
        strokeWidth="1.65"
        strokeLinecap="round"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.55, ease: SKETCH_EASE }}
      />
      {/* Interlocking glossy 3D-inspired ribbon loop */}
      <motion.path
        d="M14.5 22.5 C11.5 17.5, 16.5 12.5, 22 14.5 C27.5 16.5, 29.5 25.5, 23 28.5 C17.5 31, 12 27.5, 14.5 22.5 Z"
        stroke="#202020"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.5, delay: shouldAnimate ? 0.16 : 0, ease: SKETCH_EASE }}
      />
      <motion.path
        d="M21.5 19.5 C25 14.5, 32 16, 31.5 22 C31 27.5, 24.5 29.5, 20.5 25.5"
        stroke="#FF719C"
        strokeWidth="2.2"
        strokeLinecap="round"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.45, delay: shouldAnimate ? 0.3 : 0, ease: SKETCH_EASE }}
      />
      {/* Color registration dots */}
      <motion.circle
        cx="31.5"
        cy="12.5"
        r="2"
        fill="#FFD83D"
        stroke="#202020"
        strokeWidth="1"
        initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.25, delay: shouldAnimate ? 0.44 : 0 }}
      />
      <motion.circle
        cx="12.5"
        cy="31.5"
        r="1.7"
        fill="#76BFFF"
        stroke="#202020"
        strokeWidth="0.9"
        initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.25, delay: shouldAnimate ? 0.5 : 0 }}
      />
    </svg>
  );
}

const BORDER_VARIANTS = [
  {
    main: 'M 5 4 L 395 5.2 L 394.5 295.2 L 4.5 294 Z',
    echo: 'M 1 7 L 24 4 M 376 2.5 L 399 7.2 M 396.5 278 L 394 298.5 M 22 296.5 L 1 292.5',
    under: 'M 7 6.5 L 392 7.5 L 392.5 292.8 L 6.8 292 Z',
  },
  {
    main: 'M 4.5 5 C 140 3.6, 260 6.4, 394.5 4.8 L 395.2 294.6 C 255 296, 135 293.4, 4.8 295 L 4.5 5 Z',
    echo: 'M 7.5 1.5 L 7.5 15 M 391.5 1.5 L 391.5 14 M 4.5 297.2 L 26 295 M 372 296 L 398.5 293.2',
    under: 'M 6.5 7 L 393 6.2 L 393.4 293 L 6.2 293.6 Z',
  },
  {
    main: 'M 5.5 4.8 L 393.5 4 L 394.2 294.2 L 5.8 295 Z',
    echo: 'M 9.5 8 L 390 7.4 M 391.2 9.5 L 390.6 290.5 M 388 291.5 L 9.5 292 M 8.2 289.5 L 9.2 9.5',
    under: 'M 3.5 6.8 L 395.8 6 L 396 292.5',
  },
  {
    main: 'M 6.5 4.4 L 393.5 5.8 L 394.8 293.8 L 6 294.8 L 5 6.5 Z',
    echo: 'M 1 8.8 L 19 4.4 M 381 4.4 L 399 8.8 M 395.8 278.5 L 391.5 298.5 M 18 296.2 L 2 291.5',
    under: 'M 8 6.5 L 391.5 7.5 L 392.2 291.8',
  },
] as const;

/**
 * Wraps any card or container in an organic multi-pass SVG hand-drawn architectural border.
 */
export function SketchBorderBox({
  children,
  variant = 0,
  className = '',
  strokeColor = 'rgba(32, 32, 32, 0.28)',
  echoColor = 'rgba(85, 85, 85, 0.22)',
  hoverAccent = true,
}: {
  children: ReactNode;
  variant?: number;
  className?: string;
  strokeColor?: string;
  echoColor?: string;
  hoverAccent?: boolean;
}) {
  const prefersReduced = useReducedMotion();
  const pathSet = BORDER_VARIANTS[Math.abs(variant) % BORDER_VARIANTS.length];

  return (
    <div className={`relative group/sketch ${className}`}>
      <svg
        viewBox="0 0 400 300"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)] z-10 overflow-visible"
      >
        <motion.path
          d={pathSet.under}
          fill="none"
          stroke={echoColor}
          strokeWidth="0.75"
          strokeLinecap="round"
          strokeDasharray="6 4"
          vectorEffect="non-scaling-stroke"
          initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 0.32 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.65, delay: 0.05, ease: SKETCH_EASE }}
        />
        <motion.path
          d={pathSet.echo}
          fill="none"
          stroke={echoColor}
          strokeWidth="0.95"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 0.52 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.6, delay: 0.16, ease: SKETCH_EASE }}
        />
        <motion.path
          d={pathSet.main}
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          className={
            hoverAccent
              ? 'transition-colors duration-200 group-hover/sketch:stroke-[#A78BFA]/70'
              : ''
          }
          initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 0.72 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.78, ease: SKETCH_EASE }}
        />
      </svg>
      {children}
    </div>
  );
}

/**
 * Translucent frosted drafting tape strip with soft specular highlight.
 */
export function SketchTapeStrip({
  className = '',
  angle = '-2deg',
  tint = '#FFD83D',
}: {
  className?: string;
  angle?: string;
  tint?: string;
}) {
  return (
    <svg
      viewBox="0 0 80 22"
      fill="none"
      aria-hidden="true"
      style={{ transform: `rotate(${angle})` }}
      className={`pointer-events-none select-none w-16 h-4.5 drop-shadow-[0_4px_6px_rgba(32,32,32,0.16)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/sketch:-translate-y-0.5 ${className}`}
    >
      <path
        d="M3 3 L76 2.5 L78.5 7 L75.5 11.5 L78.5 16 L75 19.5 L4 20 L1.5 15 L4 10.5 L1.5 6.5 Z"
        fill={tint}
        fillOpacity="0.56"
        stroke="#FFFFFF"
        strokeOpacity="0.72"
        strokeWidth="1.1"
      />
      <path
        d="M12 6.5 L64 6 M14 14.5 L58 14"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="0.9"
      />
    </svg>
  );
}

/**
 * Hand-drawn pencil nib icon for sketchbook margin annotations.
 */
export function SketchPencilNib({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className}>
      <path
        d="M13.5 3.5 L16.5 6.5 L7 16 L3 17 L4 13 L13.5 3.5 Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M11.5 5.5 L14.5 8.5" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Frosted glass punched notebook binding margin + subtle vertical rule.
 */
export function SketchBinderMargin({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none hidden lg:flex flex-col justify-between py-6 px-3 border-r border-white/65 bg-white/30 shadow-[inset_-6px_0_12px_-6px_rgba(32,32,32,0.1)] ${className}`}
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#F8F5ED]/75 border border-[#202020]/30 shadow-[inset_0_2px_4px_rgba(32,32,32,0.22)]" />
          <span className="w-2.5 h-[1.5px] bg-[#202020]/20" />
        </div>
      ))}
    </div>
  );
}

/**
 * Hand-drawn pencil underline SVG that draws itself beneath key words or headings.
 */
export function SketchUnderline({
  className = 'w-full h-3',
  color = '#FF719C',
  delay = 0.25,
}: {
  className?: string;
  color?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <svg
      viewBox="0 0 220 14"
      fill="none"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={className}
    >
      <motion.path
        d="M3 9.5 C48 4.5, 118 3.2, 217 8.5 M18 12.2 C86 9.2, 152 8.8, 206 11"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.72, delay, ease: SKETCH_EASE }}
      />
    </svg>
  );
}

/**
 * Translucent marker highlighter swipe behind bold editorial callouts.
 */
export function SketchHighlighter({
  children,
  color = '#FFD83D',
  className = '',
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <span className={`relative inline-block px-1.5 ${className}`}>
      <motion.span
        aria-hidden="true"
        initial={prefersReduced ? false : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.55, ease: SKETCH_EASE }}
        style={{ backgroundColor: color, transformOrigin: '0% 50%' }}
        className="absolute inset-x-0 bottom-0.5 top-2 -rotate-[0.8deg] rounded-[2px] opacity-85 -z-0"
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
}

/**
 * Hand-drawn loop circle highlight for numbers, steps, or callouts.
 */
export function SketchCircleHighlight({
  children,
  className = '',
  color = '#202020',
  delay = 0.2,
}: {
  children: ReactNode;
  className?: string;
  color?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <span className={`relative inline-block px-2 py-0.5 ${className}`}>
      <span className="relative z-10">{children}</span>
      <svg
        viewBox="0 0 120 46"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] overflow-visible"
      >
        <motion.path
          d="M18 8 C54 2, 108 5, 114 21 C119 36, 76 43, 28 41 C4 40, 2 22, 16 12 C32 2, 74 3, 102 9"
          stroke={color}
          strokeWidth="1.9"
          strokeLinecap="round"
          initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 0.92 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, delay, ease: SKETCH_EASE }}
        />
      </svg>
    </span>
  );
}

/**
 * Rough hand-drawn horizontal architectural divider with dimension ticks.
 */
export function SketchDivider({
  className = '',
  delay = 0,
}: {
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <div aria-hidden="true" className={`w-full overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 1200 18"
        fill="none"
        preserveAspectRatio="none"
        className="w-full h-4"
      >
        <motion.path
          d="M2 9 C240 6.5, 480 11.2, 720 8.2 C940 6, 1080 10.5, 1198 8.5"
          stroke="#555555"
          strokeWidth="1.35"
          strokeLinecap="round"
          initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 0.75 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.85, delay, ease: SKETCH_EASE }}
        />
        <motion.path
          d="M600 2 L600 16 M120 5 L120 13 M1080 5 L1080 13"
          stroke="#202020"
          strokeWidth="1.2"
          strokeLinecap="round"
          initial={prefersReduced ? false : { opacity: 0 }}
          whileInView={{ opacity: 0.65 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.4, delay: delay + 0.3 }}
        />
      </svg>
    </div>
  );
}

/**
 * Hand-drawn connecting arrow that draws on scroll.
 */
export function SketchArrow({
  direction = 'right',
  className = 'w-24 h-10',
  color = '#202020',
  delay = 0.15,
}: {
  direction?: 'right' | 'down' | 'arc-right';
  className?: string;
  color?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  const paths =
    direction === 'down'
      ? {
          shaft: 'M16 2 C14 18, 19 36, 15 54',
          head: 'M8 46 L15 56 L23 47',
          viewBox: '0 0 32 62',
        }
      : direction === 'arc-right'
        ? {
            shaft: 'M4 26 C34 4, 72 4, 102 22',
            head: 'M94 14 L104 23 L92 27',
            viewBox: '0 0 112 36',
          }
        : {
            shaft: 'M3 16 C32 13, 66 18, 98 15',
            head: 'M88 8 L100 15 L89 23',
            viewBox: '0 0 108 32',
          };

  return (
    <svg
      viewBox={paths.viewBox}
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <motion.path
        d={paths.shaft}
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray={direction === 'arc-right' ? '4 4' : undefined}
        initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.68, delay, ease: SKETCH_EASE }}
      />
      <motion.path
        d={paths.head}
        stroke={color}
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.32, delay: delay + 0.45, ease: SKETCH_EASE }}
      />
    </svg>
  );
}

export type SketchCategorySlug =
  | 'electronics'
  | 'books'
  | 'fashion'
  | 'accessories'
  | 'furniture'
  | 'sports'
  | 'essentials';

/**
 * Custom hand-drawn architectural SVG icons for each CampusLoop sketchbook category.
 */
export function SketchCategoryIcon({
  slug,
  className = 'w-7 h-7',
}: {
  slug: SketchCategorySlug;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const drawProps = {
    initial: prefersReduced ? false : { pathLength: 0, opacity: 0 },
    whileInView: { pathLength: 1, opacity: 1 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration: 0.65, ease: SKETCH_EASE },
  };
  const strokeProps = {
    stroke: 'currentColor',
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (slug) {
    case 'electronics':
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <motion.path d="M6 17V14C6 8.5 10.5 4.5 16 4.5C21.5 4.5 26 8.5 26 14V17" {...strokeProps} {...drawProps} />
          <motion.rect x="4.5" y="16" width="5.5" height="9" rx="2" fill="#76BFFF" {...strokeProps} {...drawProps} />
          <motion.rect x="22" y="16" width="5.5" height="9" rx="2" fill="#76BFFF" {...strokeProps} {...drawProps} />
        </svg>
      );
    case 'books':
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <motion.path d="M5 7.5C8.5 6 12.5 6.5 16 8.5C19.5 6.5 23.5 6 27 7.5V24.5C23.5 23 19.5 23.5 16 25.5C12.5 23.5 8.5 23 5 24.5V7.5Z" {...strokeProps} {...drawProps} />
          <motion.path d="M16 8.5V25.5" stroke="#FF719C" strokeWidth="1.8" strokeLinecap="round" {...drawProps} />
          <motion.path d="M8.5 12h4.5M8.5 15.5h4M19 12h4.5M19 15.5h4" {...strokeProps} {...drawProps} />
        </svg>
      );
    case 'fashion':
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <motion.path d="M11 6.5L6.5 9.5L4.5 15.5L8.5 17V26H23.5V17L27.5 15.5L25.5 9.5L21 6.5" {...strokeProps} {...drawProps} />
          <motion.path d="M11 6.5C12.2 8.8 19.8 8.8 21 6.5" stroke="#A78BFA" strokeWidth="1.8" strokeLinecap="round" {...drawProps} />
        </svg>
      );
    case 'accessories':
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <motion.circle cx="16" cy="16" r="6.5" fill="#FFD83D" {...strokeProps} {...drawProps} />
          <motion.path d="M16 12.5V16L18.5 17.5M12 6.5H20M12 25.5H20" {...strokeProps} {...drawProps} />
        </svg>
      );
    case 'furniture':
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <motion.rect x="5" y="7" width="22" height="14" rx="2" fill="#78DCA0" {...strokeProps} {...drawProps} />
          <motion.path d="M3.5 23.5H28.5M12 21V23.5M20 21V23.5" {...strokeProps} {...drawProps} />
        </svg>
      );
    case 'sports':
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <motion.path d="M6 19.5L11.5 12L17 17H25.5C26.6 17 27.5 17.9 27.5 19V22.5H5.5V20.5C5.5 20.1 5.7 19.8 6 19.5Z" fill="#78DCA0" {...strokeProps} {...drawProps} />
          <motion.path d="M5.5 22.5H27.5" stroke="#202020" strokeWidth="2" strokeLinecap="round" {...drawProps} />
        </svg>
      );
    case 'essentials':
    default:
      return (
        <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className={className}>
          <motion.path d="M8 10H24V24.5C24 25.6 23.1 26.5 22 26.5H10C8.9 26.5 8 25.6 8 24.5V10Z" fill="#A78BFA" fillOpacity="0.45" {...strokeProps} {...drawProps} />
          <motion.path d="M12 10V8C12 6.3 13.3 5 15 5H17C18.7 5 20 6.3 20 8V10" {...strokeProps} {...drawProps} />
          <motion.path d="M12.5 16.5H19.5" {...strokeProps} {...drawProps} />
        </svg>
      );
  }
}

/**
 * Custom Living 3D Sketchbook preloader.
 * Bypassed immediately when `?autostart=1` is present or already shown in session.
 */
export function SketchPreloader() {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return false;
    try {
      if (window.sessionStorage.getItem('campusloop_3d_intro_done') === '1') {
        return false;
      }
    } catch {
      // Ignore storage access errors
    }
    return true;
  });

  useEffect(() => {
    if (!visible) return;
    try {
      window.sessionStorage.setItem('campusloop_3d_intro_done', '1');
    } catch {
      // Ignore storage access errors
    }
    const timer = window.setTimeout(
      () => setVisible(false),
      prefersReduced ? 120 : 880,
    );
    return () => window.clearTimeout(timer);
  }, [visible, prefersReduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-label="Opening CampusLoop 3D sketchbook"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: -14 }}
          transition={{ duration: 0.3, ease: SKETCH_EASE }}
          className="fixed inset-0 z-[100] sketchbook-grid flex flex-col items-center justify-center px-6"
        >
          <div className="relative w-full max-w-sm glass-modal liquid-iridescent-edge p-8 paper-stack flex flex-col items-center text-center gap-4 rounded-3xl">
            <SketchTapeStrip tint="#FFD83D" angle="-2deg" className="absolute -top-2.5 left-1/2 -translate-x-1/2" />
            <SketchLogoMark className="w-16 h-16" animateDraw />

            <div className="space-y-1">
              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.16 }}
                className="font-display text-2xl font-extrabold text-[#202020] tracking-tight"
              >
                CampusLoop
              </motion.p>
              <motion.p
                initial={prefersReduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, delay: 0.28 }}
                className="font-hand text-xl text-[#555555]"
              >
                bringing 3D sketchbook to life...
              </motion.p>
            </div>

            <div className="flex items-center gap-2" aria-hidden="true">
              {['#FF719C', '#FFD83D', '#A78BFA', '#78DCA0', '#76BFFF'].map((swatch, idx) => (
                <motion.span
                  key={swatch}
                  initial={prefersReduced ? false : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: 0.28,
                    delay: prefersReduced ? 0 : 0.22 + idx * 0.055,
                    ease: SKETCH_EASE,
                  }}
                  style={{ backgroundColor: swatch }}
                  className="w-3 h-3 rounded-full border border-[#202020]"
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setVisible(false)}
              className="text-xs font-semibold text-[#555555] hover:text-[#202020] underline underline-offset-4 transition-colors"
            >
              Skip intro
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
