import { useEffect, useRef, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, type AnimationPlaybackControls } from 'framer-motion';

interface MagneticButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  disabled?: boolean;
  strength?: number;
  title?: string;
  ariaLabel?: string;
}

// Smooth magnetic tracking while cursor moves over the button
const TRACK_SPRING = { type: 'spring' as const, stiffness: 340, damping: 26, mass: 0.35 };
// Underdamped elastic springs on hover-off so text visibly overshoots center and settles back
const TEXT_OVERSHOOT_SPRING = { type: 'spring' as const, stiffness: 380, damping: 10.5, mass: 0.68 };
const FRAME_OVERSHOOT_SPRING = { type: 'spring' as const, stiffness: 320, damping: 15, mass: 0.6 };

const MAX_FRAME_OFFSET = 5;
const MAX_TEXT_OFFSET = 10;

function clampOffset(value: number, max: number): number {
  return Math.max(-max, Math.min(max, value));
}

/**
 * Interactive button with clamped magnetic pull on both the frame and inner label text.
 * On hover off, the text elastically overshoots past its resting center before settling back.
 * Automatically disabled on touch & reduced motion.
 */
export function MagneticButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  strength = 0.24,
  title,
  ariaLabel,
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const rafRef = useRef<number | null>(null);
  const animsRef = useRef<AnimationPlaybackControls[]>([]);
  const prefersReducedMotion = useReducedMotion();

  const frameX = useMotionValue(0);
  const frameY = useMotionValue(0);
  const textX = useMotionValue(0);
  const textY = useMotionValue(0);

  const stopAnimations = () => {
    for (const anim of animsRef.current) anim.stop();
    animsRef.current = [];
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      stopAnimations();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || prefersReducedMotion || e.pointerType === 'touch') return;
    const el = ref.current;
    if (!el) return;

    const clientX = e.clientX;
    const clientY = e.clientY;
    if (rafRef.current !== null) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      const relX = clientX - (rect.left + rect.width / 2);
      const relY = clientY - (rect.top + rect.height / 2);

      const targetFrameX = clampOffset(relX * strength * 0.35, MAX_FRAME_OFFSET);
      const targetFrameY = clampOffset(relY * strength * 0.35, MAX_FRAME_OFFSET);
      const targetTextX = clampOffset(relX * strength * 0.9, MAX_TEXT_OFFSET);
      const targetTextY = clampOffset(relY * strength * 0.9, MAX_TEXT_OFFSET);

      animsRef.current = [
        animate(frameX, targetFrameX, TRACK_SPRING),
        animate(frameY, targetFrameY, TRACK_SPRING),
        animate(textX, targetTextX, TRACK_SPRING),
        animate(textY, targetTextY, TRACK_SPRING),
      ];
    });
  };

  const reset = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (prefersReducedMotion) {
      stopAnimations();
      frameX.set(0);
      frameY.set(0);
      textX.set(0);
      textY.set(0);
      return;
    }

    animsRef.current = [
      animate(frameX, 0, FRAME_OVERSHOOT_SPRING),
      animate(frameY, 0, FRAME_OVERSHOOT_SPRING),
      animate(textX, 0, TEXT_OVERSHOOT_SPRING),
      animate(textY, 0, TEXT_OVERSHOOT_SPRING),
    ];
  };

  const variantClasses: Record<NonNullable<MagneticButtonProps['variant']>, string> = {
    primary:
      'bg-[#141416] text-[#F9F9F8] hover:bg-[#232327] active:bg-[#0D0D0F] shadow-[0_1px_2px_rgba(0,0,0,0.16)]',
    secondary:
      'bg-white text-[#141416] border border-[#D9D9D4] hover:bg-[#F7F7F5] hover:border-[#C2C2BC]',
    ghost: 'bg-transparent text-[#3F3F46] hover:text-[#141416] hover:bg-[#EAEAE5]',
  };

  const sizeClasses: Record<NonNullable<MagneticButtonProps['size']>, string> = {
    sm: 'px-3.5 py-2 text-xs min-h-[38px]',
    md: 'px-5 py-2.5 text-sm min-h-[42px]',
    lg: 'px-6 py-3 text-sm min-h-[46px]',
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={reset}
      onBlur={reset}
      style={{ x: frameX, y: frameY }}
      whileTap={disabled || prefersReducedMotion ? undefined : { scale: 0.97 }}
      title={title}
      aria-label={ariaLabel}
      className={`relative inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 select-none disabled:opacity-45 disabled:pointer-events-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
    >
      <motion.span
        style={{ x: textX, y: textY }}
        className="inline-flex items-center justify-center gap-2 pointer-events-none"
      >
        {children}
      </motion.span>
    </motion.button>
  );
}
