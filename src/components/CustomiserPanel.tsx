import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from 'framer-motion';
import { Redo2, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
import {
  ACCENT_BEAD_OPTIONS,
  BEAD_COLOR_SWATCHES,
  BEAD_FONT_OPTIONS,
  CHARM_OPTIONS,
  CORD_PRESETS,
  HARDWARE_FINISH_OPTIONS,
  KNOT_STYLE_OPTIONS,
  MAX_NAME_LENGTH,
  PALETTE_LIBRARY,
  resolveLetterColor,
  TAIL_STYLE_OPTIONS,
  TIP_COLOR_SWATCHES,
  type CordPresetSpec,
  type PaletteSpec,
  type TagDesign,
} from '../types/tag';

type PanelTab = 'text' | 'color' | 'cord' | 'charms' | 'finish';

interface CustomiserPanelProps {
  design: TagDesign;
  onChange: (patch: Partial<TagDesign>) => void;
  onSelectPalette: (palette: PaletteSpec) => void;
  onSelectCordPreset: (cord: CordPresetSpec) => void;
  onReset: () => void;
  onRandomize: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const TABS: { id: PanelTab; label: string }[] = [
  { id: 'text', label: 'Text' },
  { id: 'color', label: 'Color' },
  { id: 'cord', label: 'Cord' },
  { id: 'charms', label: 'Charms' },
  { id: 'finish', label: 'Finish' },
];

const TAB_TRACK_SPRING = { type: 'spring' as const, stiffness: 340, damping: 26, mass: 0.35 };
const TAB_OVERSHOOT_SPRING = { type: 'spring' as const, stiffness: 380, damping: 10.5, mass: 0.68 };
const TAB_SLIDE_SPRING = { type: 'spring' as const, stiffness: 420, damping: 32, mass: 0.7 };
const TAB_MAX_OFFSET = 7;

function clamp(val: number, max: number) {
  return Math.max(-max, Math.min(max, val));
}

interface LiveScrubPointer {
  tabId: PanelTab;
  clientX: number;
  clientY: number;
}

function MagneticTab({
  id,
  label,
  active,
  hovered,
  scrubPointer,
  onSelect,
  onHoverStart,
}: {
  id: PanelTab;
  label: string;
  active: boolean;
  hovered: boolean;
  scrubPointer: LiveScrubPointer | null;
  onSelect: () => void;
  onHoverStart: () => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const rafRef = useRef<number | null>(null);
  const animsRef = useRef<AnimationPlaybackControls[]>([]);
  const prefersReducedMotion = useReducedMotion();

  const textX = useMotionValue(0);
  const textY = useMotionValue(0);

  const springTo = (clientX: number, clientY: number, isTouch = false) => {
    if (prefersReducedMotion) return;
    const el = ref.current;
    if (!el || rafRef.current !== null) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = el.getBoundingClientRect();
      const relX = clientX - (rect.left + rect.width / 2);
      const relY = clientY - (rect.top + rect.height / 2);
      const boost = isTouch ? 1.3 : 1;

      animsRef.current = [
        animate(textX, clamp(relX * 0.24 * boost, TAB_MAX_OFFSET), TAB_TRACK_SPRING),
        animate(textY, clamp(relY * 0.28 * boost, TAB_MAX_OFFSET * 0.7), TAB_TRACK_SPRING),
      ];
    });
  };

  const reset = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (prefersReducedMotion) {
      for (const a of animsRef.current) a.stop();
      textX.set(0);
      textY.set(0);
      return;
    }
    animsRef.current = [
      animate(textX, 0, TAB_OVERSHOOT_SPRING),
      animate(textY, 0, TAB_OVERSHOOT_SPRING),
    ];
  };

  const wasScrubbingRef = useRef(false);

  // Drive live magnetic pull / elastic release when finger scrubs across the tab bar on phones
  useEffect(() => {
    if (scrubPointer && scrubPointer.tabId === id) {
      wasScrubbingRef.current = true;
      springTo(scrubPointer.clientX, scrubPointer.clientY, true);
    } else if (wasScrubbingRef.current) {
      wasScrubbingRef.current = false;
      reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrubPointer?.tabId, scrubPointer?.clientX, scrubPointer?.clientY]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      for (const a of animsRef.current) a.stop();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (prefersReducedMotion || e.pointerType === 'touch') return;
    springTo(e.clientX, e.clientY, false);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'touch') return;
    reset();
  };

  return (
    <motion.button
      ref={ref}
      data-tab-id={id}
      role="tab"
      type="button"
      aria-selected={active}
      onClick={onSelect}
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') onHoverStart();
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onBlur={reset}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
      className={`relative flex-1 px-1.5 sm:px-3 py-2 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors select-none ${
        active || hovered ? 'text-[#141416]' : 'text-[#52525B]'
      }`}
    >
      {/* Smooth sliding hover / hold background */}
      {hovered && !active && (
        <motion.span
          layoutId="customiser-tab-hover"
          aria-hidden="true"
          transition={prefersReducedMotion ? { duration: 0 } : TAB_SLIDE_SPRING}
          className="absolute inset-0 z-0 rounded-md bg-black/[0.07]"
        />
      )}

      {/* Smooth sliding active white pill */}
      {active && (
        <motion.span
          layoutId="customiser-tab-active"
          aria-hidden="true"
          transition={prefersReducedMotion ? { duration: 0 } : TAB_SLIDE_SPRING}
          className="absolute inset-0 z-[1] rounded-md bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
        />
      )}

      {/* Magnetic overshooting label text */}
      <motion.span
        style={{ x: textX, y: textY }}
        className="relative z-10 inline-flex items-center justify-center pointer-events-none"
      >
        {label}
      </motion.span>
    </motion.button>
  );
}

export function CustomiserPanel({
  design,
  onChange,
  onSelectPalette,
  onSelectCordPreset,
  onReset,
  onRandomize,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: CustomiserPanelProps) {
  const [tab, setTab] = useState<PanelTab>('text');
  const [hoveredTab, setHoveredTab] = useState<PanelTab | null>(null);
  const [scrubPointer, setScrubPointer] = useState<LiveScrubPointer | null>(null);
  const [selectedLetterIdx, setSelectedLetterIdx] = useState<number>(0);

  const tabListRef = useRef<HTMLDivElement>(null);
  const scrubbingRef = useRef(false);

  const resolveTabFromX = (clientX: number): PanelTab | null => {
    const el = tabListRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const rel = Math.max(0, Math.min(0.9999, (clientX - rect.left) / rect.width));
    const idx = Math.floor(rel * TABS.length);
    return TABS[idx]?.id ?? null;
  };

  const handleTabListPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch') return;
    scrubbingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore unsupported pointer capture
    }
    const hit = resolveTabFromX(e.clientX);
    if (hit) {
      setHoveredTab(hit);
      setTab(hit);
      setScrubPointer({ tabId: hit, clientX: e.clientX, clientY: e.clientY });
    }
  };

  const handleTabListPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch' || !scrubbingRef.current) return;
    const hit = resolveTabFromX(e.clientX);
    if (hit) {
      setHoveredTab(hit);
      setTab((prev) => (prev === hit ? prev : hit));
      setScrubPointer({ tabId: hit, clientX: e.clientX, clientY: e.clientY });
    }
  };

  const endTabScrub = () => {
    if (!scrubbingRef.current) return;
    scrubbingRef.current = false;
    setHoveredTab(null);
    setScrubPointer(null);
  };

  const chars = Array.from(design.name.trim()).slice(0, MAX_NAME_LENGTH);
  const safeLetterIdx = Math.min(selectedLetterIdx, Math.max(0, chars.length - 1));

  const setSingleLetterColor = (idx: number, hex: string) => {
    const nextColors = chars.map((_, i) => resolveLetterColor(design, i));
    nextColors[idx] = hex.toUpperCase();
    onChange({
      letterColorMode: 'custom',
      letterColors: nextColors,
    });
  };

  return (
    <div className="bg-white border border-[#E2E2DC] rounded-xl flex flex-col overflow-hidden">
      {/* Panel Action Bar */}
      <div className="px-5 py-3.5 border-b border-[#EAEAE5] flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-[#141416]">Customise Keychain</h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo (Ctrl+Z)"
            aria-label="Undo last change"
            className="p-2 rounded-md text-[#52525B] hover:text-[#141416] hover:bg-[#F4F4F2] disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo (Ctrl+Y)"
            aria-label="Redo change"
            className="p-2 rounded-md text-[#52525B] hover:text-[#141416] hover:bg-[#F4F4F2] disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <span aria-hidden="true" className="w-px h-4 bg-[#E2E2DC] mx-1" />
          <button
            type="button"
            onClick={onRandomize}
            title="Shuffle curated keychain"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#3F3F46] hover:text-[#141416] hover:bg-[#F4F4F2] transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            Shuffle
          </button>
          <button
            type="button"
            onClick={onReset}
            title="Reset to default"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-[#3F3F46] hover:text-[#141416] hover:bg-[#F4F4F2] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Tab Selector with sliding white active pill, desktop hover & phone hold-and-slide scrubbing */}
      <div className="px-3 sm:px-4 pt-3 pb-2 border-b border-[#EAEAE5]">
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="Customisation sections"
          onPointerDown={handleTabListPointerDown}
          onPointerMove={handleTabListPointerMove}
          onPointerUp={endTabScrub}
          onPointerCancel={endTabScrub}
          onPointerLeave={() => {
            if (!scrubbingRef.current) setHoveredTab(null);
          }}
          className="relative flex w-full items-center p-1 rounded-lg bg-[#F1F1EE] gap-0.5 touch-pan-y select-none"
        >
          {TABS.map((t) => (
            <MagneticTab
              key={t.id}
              id={t.id}
              label={t.label}
              active={tab === t.id}
              hovered={hoveredTab === t.id}
              scrubPointer={scrubPointer}
              onHoverStart={() => setHoveredTab(t.id)}
              onSelect={() => setTab(t.id)}
            />
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-5 flex flex-col gap-5">
        {tab === 'text' && (
          <>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="tag-name" className="text-xs font-medium text-[#27272A]">
                  Keychain Name
                </label>
                <span className="text-[11px] text-[#71717A] tabular-nums">
                  {design.name.length}/{MAX_NAME_LENGTH} letters
                </span>
              </div>
              <input
                id="tag-name"
                type="text"
                maxLength={MAX_NAME_LENGTH}
                value={design.name}
                onChange={(e) => onChange({ name: e.target.value.toUpperCase() })}
                placeholder="e.g. AMIR"
                className="w-full px-3.5 py-2.5 text-base font-bold uppercase tracking-wide rounded-lg border border-[#DCDCD6] bg-[#FAFAFA] focus:bg-white text-[#141416] transition-colors"
              />
              <span className="text-[11px] text-[#71717A]">
                Each character becomes an individual 3D-printed letter bead strung along the braided cord.
              </span>
            </div>

            <div className="h-px bg-[#EFEFEA]" />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-[#27272A]">Bead Letter Font</span>
              <div className="flex flex-col gap-1.5">
                {BEAD_FONT_OPTIONS.map((font) => {
                  const active = design.beadFont === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => onChange({ beadFont: font.id })}
                      className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between text-left transition-colors ${
                        active
                          ? 'border-[#141416] bg-[#F7F7F5]'
                          : 'border-[#E2E2DC] bg-white hover:border-[#BDBDB5]'
                      }`}
                    >
                      <span
                        className="text-[16px] text-[#141416] tracking-wide"
                        style={{ fontFamily: font.family, fontWeight: font.weight }}
                      >
                        {font.label}
                      </span>
                      <span className="text-[11px] text-[#71717A]">{font.styleNote}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === 'color' && (
          <>
            {/* Palette Presets */}
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-medium text-[#27272A]">Tag Color Palette</span>
              <div className="grid grid-cols-2 gap-2">
                {PALETTE_LIBRARY.map((pal) => {
                  const active =
                    design.letterColorMode === 'palette' && design.paletteId === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => onSelectPalette(pal)}
                      className={`p-2.5 rounded-lg border text-left flex flex-col gap-2 transition-colors ${
                        active
                          ? 'border-[#141416] bg-[#F7F7F5]'
                          : 'border-[#E2E2DC] bg-white hover:border-[#C2C2BA]'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {pal.colors.slice(0, 5).map((hex, i) => (
                          <span
                            key={i}
                            aria-hidden="true"
                            className="w-4 h-4 rounded-full border border-black/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-[#141416]">{pal.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[#EFEFEA]" />

            {/* Individual Letter Bead Coloring */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#27272A]">Per-Letter Bead Color</span>
                <span className="text-[11px] text-[#71717A]">Tap a letter below</span>
              </div>

              {chars.length > 0 ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {chars.map((ch, idx) => {
                      if (ch === ' ') return null;
                      const beadColor = resolveLetterColor(design, idx);
                      const isSelected = idx === safeLetterIdx;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedLetterIdx(idx)}
                          className={`w-10 h-10 rounded-lg font-bold text-base border transition-transform flex items-center justify-center ${
                            isSelected
                              ? 'ring-2 ring-[#1F4FD8] ring-offset-2 scale-105 border-black/20'
                              : 'border-black/15 hover:scale-105'
                          }`}
                          style={{
                            backgroundColor: beadColor,
                            color: ['#2B2D31', '#343A40', '#212529', '#495057', '#3B5BDB', '#7048E8'].includes(
                              beadColor.toUpperCase()
                            )
                              ? '#FFFFFF'
                              : '#18181B',
                          }}
                          aria-label={`Edit color of letter ${ch}`}
                        >
                          {ch.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {BEAD_COLOR_SWATCHES.map((sw) => {
                      const activeHex = resolveLetterColor(design, safeLetterIdx).toUpperCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          title={`${sw.label} (${sw.hex})`}
                          aria-label={`Set letter color to ${sw.label}`}
                          onClick={() => setSingleLetterColor(safeLetterIdx, sw.hex)}
                          className={`w-7 h-7 rounded-full border transition-transform ${
                            activeHex === sw.hex
                              ? 'ring-2 ring-[#141416] ring-offset-1 scale-110 border-black/20'
                              : 'border-black/15 hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      );
                    })}
                    <label className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#DCDCD6] bg-[#FAFAFA]">
                      <input
                        type="color"
                        value={resolveLetterColor(design, safeLetterIdx)}
                        onChange={(e) => setSingleLetterColor(safeLetterIdx, e.target.value)}
                        className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                      />
                      <span className="text-[11px] font-mono text-[#27272A]">
                        {resolveLetterColor(design, safeLetterIdx)}
                      </span>
                    </label>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#71717A]">Enter a name in the Text tab first.</p>
              )}
            </div>
          </>
        )}

        {tab === 'cord' && (
          <>
            <div className="flex flex-col gap-2.5">
              <span className="text-xs font-medium text-[#27272A]">Braided Cord Preset</span>
              <div className="grid grid-cols-2 gap-2">
                {CORD_PRESETS.map((cord) => {
                  const active = design.cordPreset === cord.id;
                  return (
                    <button
                      key={cord.id}
                      type="button"
                      onClick={() => onSelectCordPreset(cord)}
                      className={`p-2.5 rounded-lg border text-left flex items-center gap-2.5 transition-colors ${
                        active
                          ? 'border-[#141416] bg-[#F7F7F5]'
                          : 'border-[#E2E2DC] bg-white hover:border-[#C2C2BA]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="w-7 h-7 rounded-full border border-black/15 shrink-0"
                        style={{
                          background: `repeating-linear-gradient(-45deg, ${cord.cordColor}, ${cord.cordColor} 4px, ${cord.cordFleckColor} 4px, ${cord.cordFleckColor} 7px)`,
                        }}
                      />
                      <span className="text-xs font-semibold text-[#141416] truncate">
                        {cord.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#27272A]">Rope Color</span>
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#DCDCD6] bg-[#FAFAFA]">
                  <input
                    type="color"
                    value={design.cordColor}
                    onChange={(e) =>
                      onChange({ cordPreset: 'custom', cordColor: e.target.value.toUpperCase() })
                    }
                    className="w-6 h-6 border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-[#27272A]">{design.cordColor}</span>
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#27272A]">Fleck Stitch</span>
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[#DCDCD6] bg-[#FAFAFA]">
                  <input
                    type="color"
                    value={design.cordFleckColor}
                    onChange={(e) =>
                      onChange({ cordPreset: 'custom', cordFleckColor: e.target.value.toUpperCase() })
                    }
                    className="w-6 h-6 border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-[#27272A]">{design.cordFleckColor}</span>
                </div>
              </label>
            </div>

            <div className="h-px bg-[#EFEFEA]" />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-[#27272A]">Spacer Knotting</span>
              <div className="flex flex-col gap-1.5">
                {KNOT_STYLE_OPTIONS.map((k) => (
                  <button
                    key={k.id}
                    type="button"
                    onClick={() => onChange({ cordKnotStyle: k.id })}
                    className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between text-left transition-colors ${
                      design.cordKnotStyle === k.id
                        ? 'border-[#141416] bg-[#F7F7F5]'
                        : 'border-[#E2E2DC] bg-white hover:border-[#BDBDB5]'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#141416]">{k.label}</span>
                    <span className="text-[11px] text-[#71717A]">{k.note}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* End Cap Tips & Tail Shape */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-[#27272A]">Cord End Cap Color</span>
              <div className="flex flex-wrap items-center gap-2">
                {TIP_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    aria-label={`Set end cap color to ${sw.label}`}
                    onClick={() => onChange({ tipColor: sw.hex })}
                    className={`w-7 h-7 rounded-full border transition-transform ${
                      design.tipColor.toUpperCase() === sw.hex
                        ? 'ring-2 ring-[#1F4FD8] ring-offset-2 scale-105 border-black/20'
                        : 'border-black/15 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                ))}
                <label className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#DCDCD6] bg-[#FAFAFA]">
                  <input
                    type="color"
                    value={design.tipColor}
                    onChange={(e) => onChange({ tipColor: e.target.value.toUpperCase() })}
                    className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-[#27272A]">{design.tipColor}</span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#27272A]">Tail Spread</span>
              <div className="inline-flex items-center p-0.5 rounded-md bg-[#F1F1EE] gap-0.5">
                {TAIL_STYLE_OPTIONS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onChange({ tailStyle: t.id })}
                    className={`px-3 py-1.5 text-xs font-medium rounded-[4px] transition-colors ${
                      design.tailStyle === t.id
                        ? 'bg-white text-[#141416] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                        : 'text-[#52525B] hover:text-[#141416]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'charms' && (
          <>
            {/* End Accent Bead */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-[#27272A]">End Accent Bead</span>
              <div className="grid grid-cols-5 gap-1.5">
                {ACCENT_BEAD_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChange({ accentBeadShape: opt.id })}
                    className={`px-2 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap truncate ${
                      design.accentBeadShape === opt.id
                        ? 'border-[#141416] bg-[#141416] text-white'
                        : 'border-[#E2E2DC] bg-white text-[#3F3F46] hover:border-[#BDBDB5]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {design.accentBeadShape !== 'none' && (
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#52525B]">Accent bead color</span>
                  <label className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[#DCDCD6] bg-[#FAFAFA]">
                    <input
                      type="color"
                      value={design.accentBeadColor}
                      onChange={(e) => onChange({ accentBeadColor: e.target.value.toUpperCase() })}
                      className="w-5 h-5 border-0 bg-transparent p-0 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-[#27272A]">{design.accentBeadColor}</span>
                  </label>
                </div>
              )}
            </div>

            <div className="h-px bg-[#EFEFEA]" />

            {/* Primary Hanging Charm */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#27272A]">Keyring Charm 1</span>
                {design.charmPrimary !== 'none' && (
                  <input
                    type="color"
                    aria-label="Primary charm color"
                    value={design.charmPrimaryColor}
                    onChange={(e) => onChange({ charmPrimaryColor: e.target.value.toUpperCase() })}
                    className="w-6 h-6 border border-[#DCDCD6] rounded cursor-pointer p-0 bg-transparent"
                  />
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CHARM_OPTIONS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onChange({ charmPrimary: ch.id })}
                    className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap truncate ${
                      design.charmPrimary === ch.id
                        ? 'border-[#141416] bg-[#141416] text-white'
                        : 'border-[#E2E2DC] bg-white text-[#3F3F46] hover:border-[#BDBDB5]'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Secondary Hanging Charm */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#27272A]">Keyring Charm 2</span>
                {design.charmSecondary !== 'none' && (
                  <input
                    type="color"
                    aria-label="Secondary charm color"
                    value={design.charmSecondaryColor}
                    onChange={(e) => onChange({ charmSecondaryColor: e.target.value.toUpperCase() })}
                    className="w-6 h-6 border border-[#DCDCD6] rounded cursor-pointer p-0 bg-transparent"
                  />
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CHARM_OPTIONS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onChange({ charmSecondary: ch.id })}
                    className={`px-2.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap truncate ${
                      design.charmSecondary === ch.id
                        ? 'border-[#141416] bg-[#141416] text-white'
                        : 'border-[#E2E2DC] bg-white text-[#3F3F46] hover:border-[#BDBDB5]'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {tab === 'finish' && (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium text-[#27272A]">Keyring color</span>
              <div className="grid grid-cols-2 gap-2">
                {HARDWARE_FINISH_OPTIONS.map((hw) => (
                  <button
                    key={hw.id}
                    type="button"
                    onClick={() => onChange({ hardwareFinish: hw.id })}
                    className={`p-2.5 rounded-lg border flex items-center gap-2.5 transition-colors ${
                      design.hardwareFinish === hw.id
                        ? 'border-[#141416] bg-[#F7F7F5]'
                        : 'border-[#E2E2DC] bg-white hover:border-[#C2C2BA]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-6 h-6 rounded-full border border-black/15 shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${hw.light} 0%, ${hw.mid} 55%, ${hw.dark} 100%)`,
                      }}
                    />
                    <span className="text-xs font-semibold text-[#141416]">{hw.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
