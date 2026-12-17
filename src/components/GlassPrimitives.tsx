import { useEffect, useState, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type HTMLMotionProps,
} from 'motion/react';
import { MOTION_SPRINGS } from './MotionPrimitives';

export type GlassTone = 'neutral' | 'blue' | 'pink' | 'purple' | 'green' | 'yellow';

const TONE_CLASS: Record<GlassTone, string> = {
  neutral: 'glass-panel',
  blue: 'glass-tint-blue border border-white/80',
  pink: 'glass-tint-pink border border-white/80',
  purple: 'glass-tint-purple border border-white/80',
  green: 'glass-tint-green border border-white/80',
  yellow: 'glass-tint-yellow border border-white/80',
};

interface GlassPanelProps {
  children: ReactNode;
  tone?: GlassTone;
  iridescent?: boolean;
  className?: string;
}

/**
 * Primary translucent frosted Liquid Glass container with specular highlight rim
 * and optional iridescent dispersion edge.
 */
export function GlassPanel({
  children,
  tone = 'neutral',
  iridescent = false,
  className = '',
}: GlassPanelProps) {
  return (
    <div
      className={`rounded-2xl paper-shadow-ink ${TONE_CLASS[tone]} ${
        iridescent ? 'liquid-iridescent-edge' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface GlassCardProps {
  children: ReactNode;
  interactive?: boolean;
  iridescent?: boolean;
  className?: string;
}

/**
 * Translucent glass card for products, categories, stats, and step panels.
 */
export function GlassCard({
  children,
  interactive = true,
  iridescent = false,
  className = '',
}: GlassCardProps) {
  return (
    <div
      className={`rounded-2xl glass-card ${interactive ? 'liquid-sheen' : ''} ${
        iridescent ? 'liquid-iridescent-edge' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

interface GlassButtonProps extends HTMLMotionProps<'button'> {
  children: ReactNode;
  variant?: 'glass' | 'ink' | 'accent';
  accentColor?: string;
}

/**
 * Liquid Glass tactile button with GPU spring compression & diagonal specular sweep.
 */
export function GlassButton({
  children,
  variant = 'glass',
  accentColor,
  className = '',
  style,
  ...rest
}: GlassButtonProps) {
  const prefersReduced = useReducedMotion();
  const baseVariant =
    variant === 'ink'
      ? 'glass-button-ink'
      : variant === 'accent'
        ? 'glass-button text-[#202020]'
        : 'glass-button text-[#202020]';

  return (
    <motion.button
      whileHover={prefersReduced ? undefined : { y: -1.5 }}
      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
      transition={MOTION_SPRINGS.tactile}
      style={{
        ...(accentColor ? { background: accentColor } : {}),
        ...style,
      }}
      className={`rounded-xl font-bold classic-btn-sheen ${baseVariant} ${className}`}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/**
 * Ambient soft chromatic light spheres anchored behind translucent glass spreads.
 * GPU-compositor scroll parallax on desktop; stays static on mobile or reduced-motion.
 */
export function GlassAmbientBackdrop({ className = '' }: { className?: string }) {
  const prefersReduced = useReducedMotion();
  const [parallaxEnabled, setParallaxEnabled] = useState(false);
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReduced) {
      setParallaxEnabled(false);
      return;
    }
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setParallaxEnabled(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [prefersReduced]);

  const blueY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const pinkY = useTransform(scrollYProgress, [0, 1], [0, 85]);
  const purpleY = useTransform(scrollYProgress, [0, 1], [0, -55]);
  const greenY = useTransform(scrollYProgress, [0, 1], [0, 65]);
  const yellowY = useTransform(scrollYProgress, [0, 1], [0, -45]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-20 overflow-hidden ${className}`}
    >
      <motion.div
        className="absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full opacity-55 will-change-transform"
        style={{
          y: parallaxEnabled ? blueY : 0,
          background: 'radial-gradient(circle, rgba(118, 191, 255, 0.34) 0%, transparent 70%)',
        }}
      />
      <motion.div
        className="absolute top-[18%] -right-24 w-[420px] h-[420px] rounded-full opacity-50 will-change-transform"
        style={{
          y: parallaxEnabled ? pinkY : 0,
          background: 'radial-gradient(circle, rgba(255, 113, 156, 0.28) 0%, transparent 70%)',
        }}
      />
      <motion.div
        className="absolute top-[48%] left-[12%] w-[480px] h-[480px] rounded-full opacity-45 will-change-transform"
        style={{
          y: parallaxEnabled ? purpleY : 0,
          background: 'radial-gradient(circle, rgba(167, 139, 250, 0.26) 0%, transparent 70%)',
        }}
      />
      <motion.div
        className="absolute bottom-[10%] right-[10%] w-[440px] h-[440px] rounded-full opacity-45 will-change-transform"
        style={{
          y: parallaxEnabled ? greenY : 0,
          background: 'radial-gradient(circle, rgba(120, 220, 160, 0.28) 0%, transparent 70%)',
        }}
      />
      <motion.div
        className="absolute -bottom-24 left-[34%] w-[400px] h-[400px] rounded-full opacity-40 will-change-transform"
        style={{
          y: parallaxEnabled ? yellowY : 0,
          background: 'radial-gradient(circle, rgba(255, 216, 61, 0.26) 0%, transparent 70%)',
        }}
      />
    </div>
  );
}
