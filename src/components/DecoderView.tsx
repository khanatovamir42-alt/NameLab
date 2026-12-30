import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Download,
  FileJson,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  ACCENT_BEAD_OPTIONS,
  BEAD_FONT_OPTIONS,
  CHARM_OPTIONS,
  CORD_PRESETS,
  DEFAULT_DESIGN,
  getKeychainDimensionsMm,
  getPaletteSpec,
  HARDWARE_FINISH_OPTIONS,
  KNOT_STYLE_OPTIONS,
  resolveLetterColor,
  TAIL_STYLE_OPTIONS,
  type StudioBackdrop,
  type TagDesign,
} from '../types/tag';
import {
  decodeDesignCode,
  encodeDesignCode,
  getShortRefCode,
} from '../lib/designCode';
import { copyToClipboard } from '../lib/clipboard';
import {
  downloadJsonSpec,
  downloadManufacturingSvg,
  downloadPngFile,
} from '../lib/exportTag';
import { TagStage3D } from './TagStage3D';
import { MagneticButton } from './MagneticButton';

interface DecoderViewProps {
  initialCode?: string;
  onNotify: (message: string) => void;
}

export function DecoderView({ initialCode, onNotify }: DecoderViewProps) {
  const sampleCode = useMemo(() => encodeDesignCode(DEFAULT_DESIGN), []);
  const [inputCode, setInputCode] = useState(initialCode || sampleCode);
  const [backdrop, setBackdrop] = useState<StudioBackdrop>('light');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const result = useMemo(() => decodeDesignCode(inputCode), [inputCode]);

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setInputCode(text);
        onNotify('Pasted code from clipboard.');
      }
    } catch {
      onNotify('Clipboard read blocked. Paste directly into the text box (Ctrl/Cmd+V).');
    }
  };

  const handleSimulateCorruption = () => {
    const base = inputCode.trim() || sampleCode;
    if (base.length < 10) return;
    const mid = Math.floor(base.length / 2);
    const replacement = base[mid] === 'A' ? 'B' : 'A';
    setInputCode(`${base.slice(0, mid)}${replacement}${base.slice(mid + 1)}`);
  };

  const buildSpecRows = (d: TagDesign, refCode: string) => {
    const dims = getKeychainDimensionsMm(d);
    const palette = getPaletteSpec(d.paletteId);
    const font = BEAD_FONT_OPTIONS.find((f) => f.id === d.beadFont)?.label ?? d.beadFont;
    const cordPreset = CORD_PRESETS.find((c) => c.id === d.cordPreset)?.label ?? 'Custom';
    const knotLabel = KNOT_STYLE_OPTIONS.find((k) => k.id === d.cordKnotStyle)?.label ?? d.cordKnotStyle;
    const accentLabel = ACCENT_BEAD_OPTIONS.find((a) => a.id === d.accentBeadShape)?.label ?? d.accentBeadShape;
    const hwLabel = HARDWARE_FINISH_OPTIONS.find((h) => h.id === d.hardwareFinish)?.label ?? d.hardwareFinish;
    const tailLabel = TAIL_STYLE_OPTIONS.find((t) => t.id === d.tailStyle)?.label ?? d.tailStyle;
    const charm1 = CHARM_OPTIONS.find((c) => c.id === d.charmPrimary)?.label ?? d.charmPrimary;
    const charm2 = CHARM_OPTIONS.find((c) => c.id === d.charmSecondary)?.label ?? d.charmSecondary;

    const beadSeq = Array.from(d.name.trim())
      .map((ch, idx) => (ch === ' ' ? null : `${ch.toUpperCase()} (${resolveLetterColor(d, idx)})`))
      .filter(Boolean)
      .join(', ');

    return [
      { label: 'Reference', value: refCode, mono: true },
      { label: 'Customer Name', value: d.name || '—' },
      { label: 'Letter Beads', value: beadSeq || '—', mono: true },
      { label: 'Bead Count', value: `${dims.letterCount} beads`, mono: true },
      { label: 'Est. Assembled Size', value: `~${dims.widthMm} × ${dims.heightMm} mm`, mono: true },
      { label: 'Nominal Bead Size', value: `~${dims.beadHeightMm} mm H × ${dims.beadDepthMm} mm D`, mono: true },
      { label: 'Color Palette', value: `${palette.label} (${d.letterColorMode})` },
      { label: 'Bead Font', value: font },
      { label: 'Cord & Fleck', value: `${cordPreset} · ${d.cordColor} / ${d.cordFleckColor}`, swatch: d.cordColor, mono: true },
      { label: 'Spacer Knotting', value: knotLabel },
      { label: 'End Cap Tips', value: d.tipColor, swatch: d.tipColor, mono: true },
      { label: 'Tail Spread', value: tailLabel },
      {
        label: 'Accent Bead',
        value: d.accentBeadShape === 'none' ? 'None' : `${accentLabel} (${d.accentBeadColor})`,
        swatch: d.accentBeadShape === 'none' ? undefined : d.accentBeadColor,
      },
      { label: 'Hardware Finish', value: `${hwLabel} ring & spacer bead` },
      {
        label: 'Keyring Charm 1',
        value: d.charmPrimary === 'none' ? 'None' : `${charm1} (${d.charmPrimaryColor})`,
        swatch: d.charmPrimary === 'none' ? undefined : d.charmPrimaryColor,
      },
      {
        label: 'Keyring Charm 2',
        value: d.charmSecondary === 'none' ? 'None' : `${charm2} (${d.charmSecondaryColor})`,
        swatch: d.charmSecondary === 'none' ? undefined : d.charmSecondaryColor,
      },
    ];
  };

  const handleCopySummary = async () => {
    if (!result.ok) return;
    const refCode = getShortRefCode(result.code);
    const rows = buildSpecRows(result.design, refCode);
    const text = [
      `NameLab Keychain Assembly Spec (${refCode})`,
      `Code schema: ${result.prefix}${result.schemaVersion} · CRC32: ${result.checksumActual}`,
      '',
      ...rows.map((r) => `${r.label}: ${r.value}`),
      '',
      `Note: 2D SVG/JSON exports do not include STL/3MF 3D-printable mesh files.`,
      '',
      `Design Code:\n${result.code}`,
    ].join('\n');

    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedSummary(true);
      onNotify('Assembly specification copied.');
      setTimeout(() => setCopiedSummary(false), 1800);
    }
  };

  const refCode = result.ok ? getShortRefCode(result.code) : 'INVALID';
  const specRows = result.ok ? buildSpecRows(result.design, refCode) : [];

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col gap-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-[clamp(1.75rem,3vw,2.35rem)] font-bold tracking-[-0.03em] text-[#141416] text-balance leading-tight">
            NameLab Owner Decoder
          </h1>
          <p className="mt-2 text-[14.5px] text-[#52525B] leading-relaxed">
            Validate customer <span className="font-mono text-xs">NL2</span> (and legacy{' '}
            <span className="font-mono text-xs">NL1</span> / <span className="font-mono text-xs">PLN1</span>) codes, inspect every bead color and charm, and export manufacturing assembly files.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[#3F3F46] shrink-0">
          <ShieldCheck className="w-4 h-4 text-[#166534]" />
          <span>Edge protection: Cloudflare Zero Trust Access</span>
        </div>
      </div>

      <div className="bg-white border border-[#E2E2DC] rounded-xl px-5 py-3.5 text-xs text-[#52525B] leading-relaxed">
        <strong className="font-semibold text-[#141416]">Security note:</strong> This decoder is built as a separate HTML bundle (<code className="font-mono text-[#141416]">/decoder</code>) with no client-side password gate. Protect <code className="font-mono text-[#141416]">/decoder*</code> in production using Cloudflare Zero Trust Access.
      </div>

      <div className="bg-white border border-[#E2E2DC] rounded-xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="decoder-input" className="text-sm font-semibold text-[#141416]">
            Customer Design Code
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setInputCode(sampleCode)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCDCD6] bg-white text-[#141416] hover:bg-[#F7F7F5] whitespace-nowrap"
            >
              Load Sample NL2
            </button>
            <button
              type="button"
              onClick={handlePaste}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCDCD6] bg-white text-[#141416] hover:bg-[#F7F7F5] whitespace-nowrap"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Paste
            </button>
            <button
              type="button"
              onClick={handleSimulateCorruption}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCDCD6] bg-white text-[#52525B] hover:text-[#141416] hover:bg-[#F7F7F5] whitespace-nowrap"
            >
              Test Tamper
            </button>
            <button
              type="button"
              onClick={() => setInputCode('')}
              className="px-3 py-1.5 text-xs font-medium rounded-md text-[#52525B] hover:text-[#141416] hover:bg-[#F4F4F2]"
            >
              Clear
            </button>
          </div>
        </div>

        <textarea
          id="decoder-input"
          rows={3}
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value)}
          spellCheck={false}
          placeholder="NL2.eyJ2IjoyLC..."
          className="w-full px-4 py-3 text-xs sm:text-[13px] font-mono rounded-lg border border-[#DCDCD6] bg-[#FAFAFA] focus:bg-white text-[#141416] break-all leading-relaxed resize-y"
        />

        {result.ok ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
            <div className="inline-flex items-center gap-2 text-[#166534] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Verified {result.prefix}{result.schemaVersion} code
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[#52525B] tabular-nums">
              <span>Schema v{result.schemaVersion}</span>
              <span aria-hidden="true">·</span>
              <span>CRC32 {result.checksumActual}</span>
              <span aria-hidden="true">·</span>
              <span>{result.payloadBytes} bytes</span>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-xs text-[#B91C1C]"
          >
            <div className="inline-flex items-center gap-2 font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{result.message}</span>
            </div>
            {result.checksumExpected && result.checksumActual && (
              <span className="font-mono text-[11px] tabular-nums shrink-0">
                Expected {result.checksumExpected} · Got {result.checksumActual}
              </span>
            )}
          </div>
        )}

        {result.ok && result.warnings.length > 0 && (
          <div className="flex items-start gap-2 text-xs text-[#92400E] pt-1">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5">
              {result.warnings.map((w, idx) => (
                <span key={idx}>{w}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {result.ok && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 flex flex-col gap-4">
            <TagStage3D
              design={result.design}
              refCode={refCode}
              backdrop={backdrop}
              onBackdropChange={setBackdrop}
              compact
            />

            <div className="bg-white border border-[#E2E2DC] rounded-xl p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <MagneticButton
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    downloadManufacturingSvg(result.design, result.code, 'front');
                    onNotify('Downloaded 2D assembly SVG (mm units).');
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>SVG (mm)</span>
                </MagneticButton>

                <MagneticButton
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    const ok = await downloadPngFile(result.design, result.code, 'front', 3);
                    onNotify(ok ? 'Downloaded transparent 3× PNG.' : 'PNG export failed.');
                  }}
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG 3× (Transparent)</span>
                </MagneticButton>

                <MagneticButton
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    downloadJsonSpec(result.design, result.code);
                    onNotify('Downloaded versioned JSON spec.');
                  }}
                >
                  <FileJson className="w-3.5 h-3.5" />
                  <span>JSON Spec</span>
                </MagneticButton>

                <a
                  href={`/#/?c=${encodeURIComponent(encodeDesignCode(result.design))}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1F4FD8] hover:underline ml-auto whitespace-nowrap"
                >
                  <span>Edit in Customiser</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <p className="border-t border-[#F0F0EB] pt-3 text-[11.5px] text-[#52525B] leading-relaxed">
                <strong className="font-semibold text-[#141416]">Export types:</strong> Interactive stage = <em>visual preview</em>. SVG = <em>2D layout reference in mm</em> (live <code className="font-mono">&lt;text&gt;</code>; convert to paths in Inkscape/CAD if needed). <em>3D-printable STL/3MF bead meshes are not yet generated by this app.</em>
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-[#E2E2DC] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EAEAE5] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#141416]">Assembly Spec Sheet</h2>
                <p className="text-[11px] text-[#71717A] mt-0.5 tabular-nums">
                  {refCode} · Bead sequence, cord, hardware & charms
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCDCD6] bg-white text-[#141416] hover:bg-[#F7F7F5] whitespace-nowrap"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedSummary ? 'Copied' : 'Copy Spec'}
              </button>
            </div>

            <div className="divide-y divide-[#F0F0EB]">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="px-5 py-2.5 flex items-center justify-between gap-4 text-xs"
                >
                  <span className="text-[#52525B] shrink-0">{row.label}</span>
                  <span
                    className={`inline-flex items-center gap-2 font-medium text-right break-words max-w-[65%] text-[#141416] ${
                      row.mono ? 'font-mono tabular-nums text-[11px]' : ''
                    }`}
                  >
                    {row.swatch && (
                      <span
                        aria-hidden="true"
                        className="w-3.5 h-3.5 rounded-sm border border-black/15 shrink-0"
                        style={{ backgroundColor: row.swatch }}
                      />
                    )}
                    <span>{row.value}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
