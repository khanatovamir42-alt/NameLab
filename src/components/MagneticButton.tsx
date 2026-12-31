import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from 'framer-motion';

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

// Smooth magnetic tracking while cursor moves or finger presses & drags
const TRACK_SPRING = { type: 'spring' as const, stiffness: 340, damping: 26, mass: 0.35 };
// Underdamped elastic springs on release / hover-off so text visibly overshoots center and settles back
const TEXT_OVERSHOOT_SPRING = { type: 'spring' as const, stiffness: 380, damping: 10.5, mass: 0.68 };
const FRAME_OVERSHOOT_SPRING = { type: 'spring' as const, stiffness: 320, damping: 15, mass: 0.6 };

const MAX_FRAME_OFFSET = 5;
const MAX_TEXT_OFFSET = 10;

function clampOffset(value: number, max: number): number {
  return Math.max(-max, Math.min(max, value));
}

/**
 * Interactive button with clamped magnetic pull on both the frame and inner label text.
 * Works on desktop hover AND phone press-and-hold / drag. On hover off or finger release,
 * the text elastically overshoots past its resting center before settling back.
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
  const pressedRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();
  const [isPressed, setIsPressed] = useState(false);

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

  const pullToward = (clientX: number, clientY: number, isTouch = false) => {
    if (disabled || prefersReducedMotion) return;
    const el = ref.current;
    if (!el || rafRef.current !== null) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      const relX = clientX - (rect.left + rect.width / 2);
      const relY = clientY - (rect.top + rect.height / 2);
      // Slight extra pull on touch so thumb feedback feels clearly alive
      const boost = isTouch ? 1.25 : 1;

      const targetFrameX = clampOffset(relX * strength * 0.35 * boost, MAX_FRAME_OFFSET);
      const targetFrameY = clampOffset(relY * strength * 0.35 * boost, MAX_FRAME_OFFSET);
      const targetTextX = clampOffset(relX * strength * 0.9 * boost, MAX_TEXT_OFFSET);
      const targetTextY = clampOffset(relY * strength * 0.9 * boost, MAX_TEXT_OFFSET);

      animsRef.current = [
        animate(frameX, targetFrameX, TRACK_SPRING),
        animate(frameY, targetFrameY, TRACK_SPRING),
        animate(textX, targetTextX, TRACK_SPRING),
        animate(textY, targetTextY, TRACK_SPRING),
      ];
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    pressedRef.current = true;
    setIsPressed(true);
    if (e.pointerType === 'touch') {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore unsupported capture
      }
      pullToward(e.clientX, e.clientY, true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || prefersReducedMotion) return;
    if (e.pointerType === 'touch' && !pressedRef.current) return;
    pullToward(e.clientX, e.clientY, e.pointerType === 'touch');
  };

  const reset = () => {
    pressedRef.current = false;
    setIsPressed(false);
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
    primary: isPressed
      ? 'bg-[#26262B] text-[#F9F9F8] shadow-[0_3px_10px_rgba(0,0,0,0.22)]'
      : 'bg-[#141416] text-[#F9F9F8] hover:bg-[#232327] active:bg-[#0D0D0F] shadow-[0_1px_2px_rgba(0,0,0,0.16)]',
    secondary: isPressed
      ? 'bg-[#F0F0EB] text-[#141416] border border-[#B8B8B0] shadow-[0_2px_6px_rgba(0,0,0,0.08)]'
      : 'bg-white text-[#141416] border border-[#D9D9D4] hover:bg-[#F7F7F5] hover:border-[#C2C2BC]',
    ghost: isPressed
      ? 'bg-[#E3E3DC] text-[#141416]'
      : 'bg-transparent text-[#3F3F46] hover:text-[#141416] hover:bg-[#EAEAE5]',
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
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={reset}
      onPointerCancel={reset}
      onPointerLeave={reset}
      onBlur={reset}
      style={{ x: frameX, y: frameY }}
      whileTap={disabled || prefersReducedMotion ? undefined : { scale: 0.96 }}
      title={title}
      aria-label={ariaLabel}
      className={`relative inline-flex items-center justify-center rounded-lg font-medium whitespace-nowrap shrink-0 transition-colors duration-150 select-none touch-pan-y disabled:opacity-45 disabled:pointer-events-none ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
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
