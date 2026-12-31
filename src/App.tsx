import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  ArrowUp,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  Link2,
  ShieldAlert,
} from 'lucide-react';
import {
  DEFAULT_DESIGN,
  DESIGN_PRESETS,
  PALETTE_LIBRARY,
  resolveLetterColor,
  type AppRoute,
  type CordPresetSpec,
  type PaletteSpec,
  type StudioBackdrop,
  type TagDesign,
} from './types/tag';
import {
  buildShareUrl,
  CURRENT_SCHEMA_VERSION,
  decodeDesignCode,
  encodeDesignCode,
  extractCodeFromUrl,
  getShortRefCode,
} from './lib/designCode';
import { copyToClipboard } from './lib/clipboard';
import { downloadManufacturingSvg, downloadPngFile } from './lib/exportTag';
import { Header } from './components/Header';
import { TagStage3D } from './components/TagStage3D';
import { NameTagSvg } from './components/NameTagSvg';
import { CustomiserPanel } from './components/CustomiserPanel';
import { PresetsView } from './components/PresetsView';
import { HowItWorksView } from './components/HowItWorksView';
import { MagneticButton } from './components/MagneticButton';

const DRAFT_STORAGE_KEY = 'namelab_keychain_design_v2';
const LEGACY_DRAFT_STORAGE_KEY = 'namelab_current_design_v1';
const LEGACY_PLINTH_KEY = 'plinth_current_design_v1';
const MAX_HISTORY = 40;

function parseRouteFromHash(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  if (raw === 'presets' || raw === 'how-it-works' || raw === 'customise') {
    return raw;
  }
  return 'customise';
}

function loadInitialDesign(): { design: TagDesign; notice: string | null } {
  try {
    const urlCode = extractCodeFromUrl();
    if (urlCode) {
      const decoded = decodeDesignCode(urlCode);
      if (decoded.ok) {
        return {
          design: decoded.design,
          notice: decoded.migrated
            ? `Loaded & upgraded legacy design ${getShortRefCode(decoded.code)}.`
            : `Loaded shared NameLab design ${getShortRefCode(decoded.code)}.`,
        };
      }
      return {
        design: DEFAULT_DESIGN,
        notice: `Shared link code could not be verified: ${decoded.message}`,
      };
    }
  } catch {
    // ignore malformed URL state on older webviews
  }

  try {
    const saved =
      localStorage.getItem(DRAFT_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_PLINTH_KEY);
    if (saved) {
      const decoded = decodeDesignCode(saved);
      if (decoded.ok) {
        return { design: decoded.design, notice: null };
      }
    }
  } catch {
    // ignore storage errors
  }

  return { design: DEFAULT_DESIGN, notice: null };
}

export default function App() {
  const initial = useMemo(() => loadInitialDesign(), []);
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());
  const [history, setHistory] = useState<TagDesign[]>([initial.design]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [backdrop, setBackdrop] = useState<StudioBackdrop>('light');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [toast, setToast] = useState<string | null>(initial.notice);
  const [draftOverride, setDraftOverride] = useState<TagDesign | null>(null);
  const [stageOutOfView, setStageOutOfView] = useState(false);

  // Inline Paste Code Slot state
  const [pasteInput, setPasteInput] = useState('');
  const [pasteFeedback, setPasteFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pushTimeoutRef = useRef<number | null>(null);

  const activeDesign = draftOverride ?? history[historyIndex];
  const designCode = useMemo(() => encodeDesignCode(activeDesign), [activeDesign]);
  const refCode = useMemo(() => getShortRefCode(designCode), [designCode]);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    if (initial.notice) {
      toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
    }
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (pushTimeoutRef.current) window.clearTimeout(pushTimeoutRef.current);
    };
  }, [initial.notice]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_STORAGE_KEY, designCode);
    } catch {
      // ignore storage quota errors
    }
  }, [designCode]);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Track main preview visibility on mobile so a compact live mini-preview bar pins under header
  useEffect(() => {
    if (route !== 'customise') {
      setStageOutOfView(false);
      return;
    }
    const el = stageWrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setStageOutOfView(!entry.isIntersecting && entry.boundingClientRect.bottom < 80);
      },
      { rootMargin: '-64px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [route]);

  const navigate = useCallback((nextRoute: AppRoute) => {
    setRoute(nextRoute);
    window.location.hash = `#/${nextRoute}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const commitDesign = useCallback(
    (next: TagDesign) => {
      if (pushTimeoutRef.current) {
        window.clearTimeout(pushTimeoutRef.current);
        pushTimeoutRef.current = null;
      }
      setDraftOverride(null);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        const updated = [...sliced, next].slice(-MAX_HISTORY);
        setHistoryIndex(updated.length - 1);
        return updated;
      });
    },
    [historyIndex]
  );

  const updateDesign = useCallback(
    (patch: Partial<TagDesign>) => {
      const next: TagDesign = { ...activeDesign, ...patch };
      setDraftOverride(next);
      if (pushTimeoutRef.current) window.clearTimeout(pushTimeoutRef.current);
      pushTimeoutRef.current = window.setTimeout(() => {
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIndex + 1);
          const updated = [...sliced, next].slice(-MAX_HISTORY);
          setHistoryIndex(updated.length - 1);
          return updated;
        });
        setDraftOverride(null);
        pushTimeoutRef.current = null;
      }, 240);
    },
    [activeDesign, historyIndex]
  );

  const handleSelectPalette = useCallback(
    (palette: PaletteSpec) => {
      const chars = Array.from(activeDesign.name.trim());
      const nextColors = chars.map((_, i) => palette.colors[i % palette.colors.length]);
      commitDesign({
        ...activeDesign,
        paletteId: palette.id,
        letterColorMode: 'palette',
        letterColors: nextColors.length > 0 ? nextColors : [...palette.colors],
      });
    },
    [activeDesign, commitDesign]
  );

  const handleSelectCordPreset = useCallback(
    (cord: CordPresetSpec) => {
      commitDesign({
        ...activeDesign,
        cordPreset: cord.id,
        cordColor: cord.cordColor,
        cordFleckColor: cord.cordFleckColor,
        tipColor: cord.defaultTipColor,
      });
    },
    [activeDesign, commitDesign]
  );

  const handleLoadFromCode = useCallback(
    (rawCode: string) => {
      const decoded = decodeDesignCode(rawCode);
      if (!decoded.ok) {
        setPasteFeedback({ type: 'error', text: decoded.message });
        return;
      }
      commitDesign(decoded.design);
      const ref = getShortRefCode(decoded.code);
      const msg = decoded.migrated
        ? `Loaded & upgraded legacy code for "${decoded.design.name}" (${ref}).`
        : `Loaded design for "${decoded.design.name}" (${ref}).`;
      setPasteFeedback({ type: 'success', text: msg });
      notify(msg);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [commitDesign, notify]
  );

  const handlePasteFromClipboard = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) return;
      setPasteInput(text);
      handleLoadFromCode(text);
    } catch {
      setPasteFeedback({
        type: 'error',
        text: 'Clipboard access blocked. Paste the code directly into the box (Ctrl/Cmd+V).',
      });
    }
  }, [handleLoadFromCode]);

  const handleUndo = useCallback(() => {
    if (draftOverride) {
      if (pushTimeoutRef.current) window.clearTimeout(pushTimeoutRef.current);
      setDraftOverride(null);
      return;
    }
    if (historyIndex > 0) setHistoryIndex((i) => i - 1);
  }, [draftOverride, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex < history.length - 1) setHistoryIndex((i) => i + 1);
  }, [history.length, historyIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo]);

  const handleCopyCode = useCallback(async () => {
    const ok = await copyToClipboard(designCode);
    if (ok) {
      setCopiedCode(true);
      notify(`Copied NameLab code (${refCode}). Send it via TikTok DM!`);
      setTimeout(() => setCopiedCode(false), 1800);
    } else {
      notify('Could not access clipboard. Select the code manually to copy.');
    }
  }, [designCode, notify, refCode]);

  const handleCopyShareLink = useCallback(async () => {
    const url = buildShareUrl(activeDesign);
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopiedLink(true);
      notify('Copied shareable NameLab link.');
      setTimeout(() => setCopiedLink(false), 1800);
    } else {
      notify('Could not copy share URL.');
    }
  }, [activeDesign, notify]);

  const handleRandomize = useCallback(() => {
    const otherPresets = DESIGN_PRESETS.filter((p) => p.design.paletteId !== activeDesign.paletteId || p.design.cordPreset !== activeDesign.cordPreset);
    const pool = otherPresets.length > 0 ? otherPresets : DESIGN_PRESETS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const keepName = activeDesign.name.trim() || picked.design.name;
    const chars = Array.from(keepName);
    const palette = PALETTE_LIBRARY.find((p) => p.id === picked.design.paletteId) ?? PALETTE_LIBRARY[0];

    commitDesign({
      ...picked.design,
      name: keepName,
      letterColors: chars.map((_, idx) => resolveLetterColor({ ...picked.design, name: keepName }, idx) || palette.colors[idx % palette.colors.length]),
    });
    notify(`Applied ${picked.label} styling.`);
  }, [activeDesign, commitDesign, notify]);

  const handleReset = useCallback(() => {
    commitDesign(DEFAULT_DESIGN);
    setPasteFeedback(null);
    notify('Reset keychain to NameLab defaults.');
  }, [commitDesign, notify]);

  const handleApplyPreset = useCallback(
    (presetDesign: TagDesign, label: string) => {
      commitDesign({ ...presetDesign });
      navigate('customise');
      notify(`Loaded "${label}" edition.`);
    },
    [commitDesign, navigate, notify]
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F4F4F2] text-[#141416]">
        <Header
          activeRoute={route}
          onNavigate={navigate}
          onCopyCode={handleCopyCode}
          copied={copiedCode}
        />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            {route === 'customise' && (
              <motion.section
                key="customise"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-10"
              >
                <div className="mb-5 sm:mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
                  <div>
                    <h1 className="text-[clamp(1.6rem,2.6vw,2.2rem)] font-bold tracking-[-0.03em] text-[#141416] text-balance leading-tight">
                      Custom 3D-printed beaded name tags
                    </h1>
                    <p className="mt-1 text-sm text-[#52525B]">
                      Pick every letter bead colour, braided cord, star bead, and charm live — then copy your code to order.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#71717A] tabular-nums whitespace-nowrap">
                    <span>NL{CURRENT_SCHEMA_VERSION} code</span>
                    <span aria-hidden="true">·</span>
                    <span>CRC32 verified</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Sticky Full Interactive 3D Keychain Stage on Desktop */}
                  <div ref={stageWrapRef} className="lg:col-span-7 lg:sticky lg:top-20 flex flex-col gap-5">
                    <TagStage3D
                      design={activeDesign}
                      refCode={refCode}
                      backdrop={backdrop}
                      onBackdropChange={setBackdrop}
                    />
                  </div>

                  {/* Right: Controls + Design Code Export + Paste Code Slot */}
                  <div className="lg:col-span-5 flex flex-col gap-5">
                    <CustomiserPanel
                      design={activeDesign}
                      onChange={updateDesign}
                      onSelectPalette={handleSelectPalette}
                      onSelectCordPreset={handleSelectCordPreset}
                      onReset={handleReset}
                      onRandomize={handleRandomize}
                      onUndo={handleUndo}
                      onRedo={handleRedo}
                      canUndo={historyIndex > 0 || draftOverride !== null}
                      canRedo={historyIndex < history.length - 1}
                    />

                    {/* Design Code Export Card */}
                    <div className="bg-white border border-[#E2E2DC] rounded-xl p-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-semibold text-[#141416]">Your Design Code</span>
                          <span aria-hidden="true" className="text-[#A1A1AA]">·</span>
                          <span className="font-mono text-[#52525B] tabular-nums">{refCode}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate('how-it-works')}
                          className="text-xs font-medium text-[#1F4FD8] hover:underline whitespace-nowrap"
                        >
                          How to order via TikTok DM
                        </button>
                      </div>

                      <div className="px-3.5 py-2.5 rounded-lg bg-[#F5F5F2] border border-[#E6E6E0] font-mono text-[11.5px] text-[#27272A] break-all max-h-20 overflow-y-auto select-all leading-relaxed">
                        {designCode}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <MagneticButton variant="primary" size="sm" onClick={handleCopyCode}>
                          {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCode ? 'Copied Code' : 'Copy Code'}</span>
                        </MagneticButton>

                        <MagneticButton variant="secondary" size="sm" onClick={handleCopyShareLink}>
                          {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                          <span>{copiedLink ? 'Copied Link' : 'Share Link'}</span>
                        </MagneticButton>

                        <MagneticButton
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            downloadManufacturingSvg(activeDesign, designCode, 'front');
                            notify('Downloaded 2D SVG (mm units).');
                          }}
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>SVG (mm)</span>
                        </MagneticButton>

                        <MagneticButton
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            const ok = await downloadPngFile(activeDesign, designCode, 'front', 3);
                            notify(ok ? 'Downloaded transparent 3× PNG.' : 'Unable to export PNG.');
                          }}
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>PNG</span>
                        </MagneticButton>
                      </div>
                    </div>

                    {/* Paste Code Slot — Load any saved design directly */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleLoadFromCode(pasteInput);
                      }}
                      className="bg-white border border-[#E2E2DC] rounded-xl p-5 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor="paste-code-slot" className="text-xs font-semibold text-[#141416]">
                          Load Saved Design Code
                        </label>
                        <button
                          type="button"
                          onClick={handlePasteFromClipboard}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52525B] hover:text-[#141416] whitespace-nowrap"
                        >
                          <ClipboardPaste className="w-3.5 h-3.5" />
                          <span>Paste & Load</span>
                        </button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="paste-code-slot"
                          type="text"
                          value={pasteInput}
                          onChange={(e) => {
                            setPasteInput(e.target.value);
                            if (pasteFeedback) setPasteFeedback(null);
                          }}
                          spellCheck={false}
                          placeholder="Paste NL2., NL1., or PLN1. code here..."
                          className="flex-1 min-w-0 px-3.5 py-2.5 text-xs font-mono rounded-lg border border-[#DCDCD6] bg-[#FAFAFA] focus:bg-white text-[#141416]"
                        />
                        <MagneticButton type="submit" variant="secondary" size="sm">
                          Load Design
                        </MagneticButton>
                      </div>

                      {pasteFeedback && (
                        <div
                          role={pasteFeedback.type === 'error' ? 'alert' : 'status'}
                          className={`flex items-start gap-2 text-xs ${
                            pasteFeedback.type === 'success' ? 'text-[#166534]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {pasteFeedback.type === 'success' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          ) : (
                            <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          )}
                          <span>{pasteFeedback.text}</span>
                        </div>
                      )}
                    </form>
                  </div>
                </div>

                {/* Compact Pinned Live Mini-Preview on Mobile when scrolled past the main 3D stage */}
                <AnimatePresence>
                  {stageOutOfView && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                      className="lg:hidden fixed top-16 inset-x-0 z-30 border-b border-[#DEDED8] bg-[#F4F4F2]/96 backdrop-blur-md shadow-[0_6px_20px_rgba(0,0,0,0.08)]"
                    >
                      <div className="max-w-[1360px] mx-auto px-4 py-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`rounded-md px-2 py-1 border shrink-0 flex items-center justify-center ${
                              backdrop === 'dark'
                                ? 'bg-[#18191D] border-[#2C2E35]'
                                : backdrop === 'stone'
                                ? 'bg-[#D9D7D0] border-[#C5C2B8]'
                                : 'bg-white border-[#E2E2DC]'
                            }`}
                          >
                            <div className="w-[140px]">
                              <NameTagSvg design={activeDesign} refCode={refCode} />
                            </div>
                          </div>
                          <div className="min-w-0 flex flex-col">
                            <span className="text-xs font-semibold text-[#141416] truncate">
                              {activeDesign.name || 'Your Name'}
                            </span>
                            <span className="text-[11px] font-mono text-[#71717A] tabular-nums">
                              Live · {refCode}
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#DCDCD6] bg-white text-[#141416] whitespace-nowrap shrink-0"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                          <span>3D View</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            )}

            {route === 'presets' && (
              <motion.div
                key="presets"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <PresetsView onApplyPreset={handleApplyPreset} />
              </motion.div>
            )}

            {route === 'how-it-works' && (
              <motion.div
                key="how-it-works"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                <HowItWorksView onStartCustomising={() => navigate('customise')} />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <footer className="border-t border-[#E2E2DC] mt-8">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#71717A]">
            <span className="inline-flex items-center gap-2">
              <img
                src="/assets/aistudio/_______________________________-_______48c90ce2.png"
                alt="NameLab logo"
                className="w-5 h-5 object-contain mix-blend-multiply shrink-0"
              />
              <span>NameLab · Custom 3D-Printed Beaded Name Tags</span>
            </span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => navigate('presets')}
                className="hover:text-[#141416] transition-colors"
              >
                Presets
              </button>
              <button
                type="button"
                onClick={() => navigate('how-it-works')}
                className="hover:text-[#141416] transition-colors"
              >
                How It Works
              </button>
            </div>
          </div>
        </footer>

        <AnimatePresence>
          {toast && (
            <motion.div
              role="status"
              aria-live="polite"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.16 }}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#141416] text-[#F9F9F8] text-xs font-medium shadow-[0_10px_28px_rgba(0,0,0,0.22)] whitespace-nowrap max-w-[92vw] truncate"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
