import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { extractCodeFromUrl } from './lib/designCode';
import { DecoderView } from './components/DecoderView';

export default function DecoderApp() {
  const [toast, setToast] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const urlCode = extractCodeFromUrl() ?? undefined;

  const notify = useCallback((message: string) => {
    setToast(message);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F4F4F2] text-[#141416]">
        <header className="sticky top-0 z-40 w-full bg-[#F4F4F2]/94 backdrop-blur-md border-b border-[#E2E2DC]">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="/decoder"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-[-0.025em] text-[#141416] whitespace-nowrap shrink-0"
            >
              <img
                src="/assets/aistudio/_______________________________-_______48c90ce2.png"
                alt="NameLab logo"
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain mix-blend-multiply shrink-0"
              />
              <span>NameLab</span>
            </a>
            <span className="hidden sm:inline text-xs font-mono text-[#52525B]">
              Owner Manufacturing Decoder
            </span>
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3F3F46] hover:text-[#141416] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Public Customiser
            </a>
          </div>
        </header>

        <main className="flex-1">
          <DecoderView initialCode={urlCode} onNotify={notify} />
        </main>

        <footer className="border-t border-[#E2E2DC] mt-8">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#71717A]">
            <span>NameLab · Internal Decoder Bundle</span>
            <span>Protect /decoder* via Cloudflare Zero Trust Access</span>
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
              transition={{ duration: 0.18 }}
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
