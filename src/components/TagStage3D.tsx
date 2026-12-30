import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Move3d, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import { getKeychainDimensionsMm, type StudioBackdrop, type TagDesign } from '../types/tag';
import { computeKeychainLayout } from '../lib/tagGeometry';
import { NameTagSvg } from './NameTagSvg';

interface TagStage3DProps {
  design: TagDesign;
  refCode: string;
  backdrop: StudioBackdrop;
  onBackdropChange: (backdrop: StudioBackdrop) => void;
  frontSvgRef?: RefObject<SVGSVGElement | null>;
  backSvgRef?: RefObject<SVGSVGElement | null>;
  compact?: boolean;
}

const TILT_SPRING = { stiffness: 190, damping: 22, mass: 0.48 };
const IDLE_TILT_X = 6;
const IDLE_TILT_Y = -5;

export function TagStage3D({
  design,
  refCode,
  backdrop,
  onBackdropChange,
  frontSvgRef,
  backSvgRef,
  compact = false,
}: TagStage3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  const [flipped, setFlipped] = useState(false);
  const [tiltEnabled, setTiltEnabled] = useState(true);
  const [isInteracting, setIsInteracting] = useState(false);
  const [zoom, setZoom] = useState<number>(1);

  const restX = !compact && !prefersReducedMotion ? IDLE_TILT_X : 0;
  const restY = !compact && !prefersReducedMotion ? IDLE_TILT_Y : 0;

  const rawRotateX = useMotionValue(restX);
  const rawRotateY = useMotionValue(restY);
  const glareX = useMotionValue(42);
  const glareY = useMotionValue(28);
  const glareOpacity = useMotionValue(design.glare && !compact ? 0.24 : 0);

  const rotateX = useSpring(rawRotateX, TILT_SPRING);
  const rotateY = useSpring(rawRotateY, TILT_SPRING);
  const smoothGlareX = useSpring(glareX, { stiffness: 180, damping: 28 });
  const smoothGlareY = useSpring(glareY, { stiffness: 180, damping: 28 });
  const smoothGlareOpacity = useSpring(glareOpacity, { stiffness: 160, damping: 26 });

  // Grounded tabletop cast shadow drifts oppositely to tilt angle for tangible 3D depth parallax
  const shadowX = useTransform(rotateY, [-18, 18], [26, -26]);
  const shadowY = useTransform(rotateX, [-14, 14], [12, 34]);
  const shadowScale = useTransform(rotateX, [-14, 14], [0.94, 1.05]);

  const glareBg = useMotionTemplate`radial-gradient(circle at ${smoothGlareX}% ${smoothGlareY}%, rgba(255,255,255,${design.glareIntensity * 0.72}) 0%, rgba(255,255,255,0) 56%)`;

  useEffect(() => {
    if (!tiltEnabled || prefersReducedMotion) {
      rawRotateX.set(0);
      rawRotateY.set(0);
      glareOpacity.set(0);
    } else if (!isInteracting) {
      rawRotateX.set(restX);
      rawRotateY.set(restY);
      glareOpacity.set(design.glare && !compact ? 0.24 : 0);
    }
  }, [tiltEnabled, prefersReducedMotion, isInteracting, restX, restY, design.glare, compact, rawRotateX, rawRotateY, glareOpacity]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const scheduleTiltFromPoint = (clientX: number, clientY: number) => {
    if (!tiltEnabled || prefersReducedMotion) return;
    const el = stageRef.current;
    if (!el || rafRef.current !== null) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));

      const maxDeg = compact ? 11 : rect.width < 520 ? 13 : 16;
      rawRotateY.set(nx * maxDeg);
      rawRotateX.set(-ny * (maxDeg * 0.76));
      glareX.set(((nx + 1) / 2) * 100);
      glareY.set(((ny + 1) / 2) * 100);
      glareOpacity.set(design.glare ? 0.62 : 0);
    });
  };

  const resetTilt = () => {
    draggingRef.current = false;
    setIsInteracting(false);
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    rawRotateX.set(tiltEnabled && !prefersReducedMotion ? restX : 0);
    rawRotateY.set(tiltEnabled && !prefersReducedMotion ? restY : 0);
    glareX.set(42);
    glareY.set(28);
    glareOpacity.set(design.glare && tiltEnabled && !prefersReducedMotion && !compact ? 0.24 : 0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && !draggingRef.current) return;
    if (!isInteracting) setIsInteracting(true);
    scheduleTiltFromPoint(e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      draggingRef.current = true;
      setIsInteracting(true);
      scheduleTiltFromPoint(e.clientX, e.clientY);
    }
  };

  const layout = computeKeychainLayout(design);
  const dims = getKeychainDimensionsMm(design);
  const aspectRatio = `${layout.viewWidth + 24} / ${layout.viewHeight + 22}`;

  const backdropClass =
    backdrop === 'dark'
      ? 'studio-stage-dark border-[#2A2D33]'
      : backdrop === 'stone'
      ? 'studio-stage-stone border-[#C8C5BC]'
      : 'studio-stage-light border-[#DFDFDA]';

  const stageTextClass = backdrop === 'dark' ? 'text-[#D4D4D8]' : 'text-[#52525B]';
  const showFloatingIdle = tiltEnabled && !prefersReducedMotion && !isInteracting && !compact;

  return (
    <div className="flex flex-col gap-3 w-full">
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={resetTilt}
        onPointerCancel={resetTilt}
        onPointerLeave={resetTilt}
        className={`relative w-full ${
          compact ? 'min-h-[250px] sm:min-h-[300px]' : 'min-h-[270px] sm:min-h-[395px] lg:min-h-[450px]'
        } rounded-xl border overflow-hidden flex items-center justify-center px-3 sm:px-6 touch-pan-y select-none transition-colors duration-200 ${backdropClass}`}
        style={{ perspective: 1100 }}
      >
        {/* Ambient spotlight sheen tracking cursor */}
        {design.glare && tiltEnabled && !prefersReducedMotion && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: glareBg, opacity: smoothGlareOpacity }}
          />
        )}

        <div
          className={`absolute top-3.5 left-4 right-4 sm:top-4 sm:left-5 sm:right-5 flex items-center justify-between text-[11px] font-mono tabular-nums pointer-events-none ${stageTextClass}`}
        >
          <span>~{dims.widthMm} × {dims.heightMm} mm · {dims.letterCount} beads</span>
          <span>
            {flipped ? 'Reverse view' : '3D preview'} · {refCode}
          </span>
        </div>

        {/* 3D Tilt Wrapper with playful gentle floating idle bob */}
        <motion.div
          animate={showFloatingIdle ? { y: [0, -5, 0] } : { y: 0 }}
          transition={
            showFloatingIdle
              ? { duration: 4.4, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.2 }
          }
          className="relative preserve-3d py-8 sm:py-10 flex items-center justify-center"
          style={{
            width: compact ? 'min(96%, 560px)' : 'min(96%, 690px)',
          }}
        >
          <motion.div
            style={{
              rotateX: tiltEnabled && !prefersReducedMotion ? rotateX : 0,
              rotateY: tiltEnabled && !prefersReducedMotion ? rotateY : 0,
              scale: zoom,
            }}
            transition={{ scale: { type: 'spring', stiffness: 260, damping: 24 } }}
            className="relative w-full preserve-3d will-change-transform"
          >
            {/* Separate Grounded Cast Shadow Plane behind the keychain (real 3D parallax!) */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[6%] bottom-[12%] h-[42%] rounded-full"
              style={{
                x: tiltEnabled && !prefersReducedMotion ? shadowX : 0,
                y: tiltEnabled && !prefersReducedMotion ? shadowY : 20,
                scale: tiltEnabled && !prefersReducedMotion ? shadowScale : 1,
                transform: 'translateZ(-42px)',
                background:
                  backdrop === 'dark'
                    ? 'radial-gradient(ellipse at center, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0) 72%)'
                    : 'radial-gradient(ellipse at center, rgba(20,22,28,0.22) 0%, rgba(20,22,28,0) 70%)',
                filter: 'blur(14px)',
              }}
            />

            {/* Floating Keychain Body Plane */}
            <motion.div
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 160, damping: 22, mass: 0.75 }
              }
              className="relative w-full preserve-3d"
              style={{ aspectRatio, transform: 'translateZ(24px)' }}
            >
              {/* Front Face */}
              <div
                className="absolute inset-0 backface-hidden"
                style={{
                  filter:
                    backdrop === 'dark'
                      ? 'drop-shadow(0 18px 24px rgba(0,0,0,0.48))'
                      : 'drop-shadow(0 12px 18px rgba(18,20,26,0.16))',
                }}
              >
                <NameTagSvg
                  design={design}
                  side="front"
                  refCode={refCode}
                  svgRef={frontSvgRef}
                  className="block w-full h-full"
                />
              </div>

              {/* Back Face */}
              <div
                className="absolute inset-0 backface-hidden"
                style={{
                  transform: 'rotateY(180deg)',
                  filter:
                    backdrop === 'dark'
                      ? 'drop-shadow(0 18px 24px rgba(0,0,0,0.48))'
                      : 'drop-shadow(0 12px 18px rgba(18,20,26,0.16))',
                }}
              >
                <NameTagSvg
                  design={design}
                  side="back"
                  refCode={refCode}
                  svgRef={backSvgRef}
                  className="block w-full h-full"
                />
              </div>
            </motion.div>
          </motion.div>
        </motion.div>

        <div
          className={`absolute bottom-3 left-4 right-4 sm:bottom-3.5 sm:left-5 sm:right-5 flex items-center justify-between text-[11px] pointer-events-none ${stageTextClass} opacity-75`}
        >
          <span>Touch drag or move cursor to tilt in 3D</span>
          <span className="tabular-nums">{Math.round(zoom * 100)}%</span>
        </div>
      </div>

      {/* Stage Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#DCDCD6] bg-white text-[#141416] hover:bg-[#F7F7F5] transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
          >
            <RotateCw className="w-3.5 h-3.5" />
            {flipped ? 'Show Front' : 'Inspect Back'}
          </button>

          <button
            type="button"
            onClick={() => setTiltEnabled((t) => !t)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
              tiltEnabled
                ? 'border-[#141416] bg-[#141416] text-white'
                : 'border-[#DCDCD6] bg-white text-[#52525B] hover:text-[#141416]'
            }`}
          >
            <Move3d className="w-3.5 h-3.5" />
            3D Tilt
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Preview backdrop"
            className="inline-flex items-center p-0.5 rounded-md bg-[#E8E8E3]"
          >
            {(['light', 'stone', 'dark'] as StudioBackdrop[]).map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => onBackdropChange(bg)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-[4px] capitalize transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                  backdrop === bg
                    ? 'bg-white text-[#141416] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[#52525B] hover:text-[#141416]'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>

          <div className="hidden sm:inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out"
              className="p-2 rounded-md border border-[#DCDCD6] bg-white text-[#3F3F46] hover:text-[#141416] hover:bg-[#F7F7F5] transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in"
              className="p-2 rounded-md border border-[#DCDCD6] bg-white text-[#3F3F46] hover:text-[#141416] hover:bg-[#F7F7F5] transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
