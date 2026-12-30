import {
  ACCENT_BEAD_OPTIONS,
  BEAD_FONT_OPTIONS,
  CHARM_OPTIONS,
  CORD_PRESETS,
  DEFAULT_DESIGN,
  HARDWARE_FINISH_OPTIONS,
  KNOT_STYLE_OPTIONS,
  MAX_NAME_LENGTH,
  PALETTE_LIBRARY,
  TAIL_STYLE_OPTIONS,
  type AccentBeadShape,
  type BeadFinish,
  type BeadFontId,
  type CharmType,
  type CordKnotStyle,
  type CordPresetId,
  type HardwareFinish,
  type LetterColorMode,
  type PaletteId,
  type TagDesign,
  type TailStyle,
} from '../types/tag';

export const DESIGN_CODE_PREFIX = 'NL';
export const CURRENT_SCHEMA_VERSION = 2;
export const MAX_DESIGN_CODE_LENGTH = 8192;

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const BASE64URL_RE = /^[A-Za-z0-9\-_]+$/;
const PREFIX_RE = /^(NL|PLN)(\d+)$/;

const VALID_PALETTES = new Set<PaletteId>(PALETTE_LIBRARY.map((p) => p.id));
const VALID_COLOR_MODES = new Set<LetterColorMode>(['palette', 'custom']);
const VALID_FONTS = new Set<BeadFontId>(BEAD_FONT_OPTIONS.map((f) => f.id));
const VALID_FINISHES = new Set<BeadFinish>(['glossy', 'silk', 'matte']);
const VALID_CORD_PRESETS = new Set<CordPresetId>([
  ...CORD_PRESETS.map((c) => c.id),
  'custom',
]);
const VALID_KNOT_STYLES = new Set<CordKnotStyle>(KNOT_STYLE_OPTIONS.map((k) => k.id));
const VALID_ACCENT_SHAPES = new Set<AccentBeadShape>(ACCENT_BEAD_OPTIONS.map((a) => a.id));
const VALID_HARDWARE = new Set<HardwareFinish>(HARDWARE_FINISH_OPTIONS.map((h) => h.id));
const VALID_CHARMS = new Set<CharmType>(CHARM_OPTIONS.map((c) => c.id));
const VALID_TAILS = new Set<TailStyle>(TAIL_STYLE_OPTIONS.map((t) => t.id));

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeChecksum(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return ((crc ^ 0xffffffff) >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  if (!BASE64URL_RE.test(b64url)) {
    throw new Error('Base64url contains invalid characters.');
  }
  const base64 = b64url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (base64.length % 4)) % 4;
  if (padLen === 3) {
    throw new Error('Invalid base64url length.');
  }
  const padded = base64 + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function clamp(value: number, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value === 'string' && HEX_COLOR_RE.test(value.trim())) {
    return value.trim().toUpperCase();
  }
  return fallback;
}

function sanitizeName(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/[\r\n\t]+/g, ' ').slice(0, MAX_NAME_LENGTH);
}

interface SerializedPayloadV2 {
  v: 2;
  n: string; // name
  pl: PaletteId; // paletteId
  lm: LetterColorMode; // letterColorMode
  lc: string[]; // letterColors
  fn: BeadFontId; // beadFont
  bf: BeadFinish; // beadFinish
  cp: CordPresetId; // cordPreset
  cc: string; // cordColor
  cf: string; // cordFleckColor
  ck: CordKnotStyle; // cordKnotStyle
  tc: string; // tipColor
  as: AccentBeadShape; // accentBeadShape
  ac: string; // accentBeadColor
  hw: HardwareFinish; // hardwareFinish
  c1: CharmType; // charmPrimary
  c1c: string; // charmPrimaryColor
  c2: CharmType; // charmSecondary
  c2c: string; // charmSecondaryColor
  ts: TailStyle; // tailStyle
  gl: 0 | 1; // glare
  gi: number; // glareIntensity
}

export function normalizeDesign(raw: Partial<TagDesign>): {
  design: TagDesign;
  warnings: string[];
} {
  const warnings: string[] = [];

  const paletteId = VALID_PALETTES.has(raw.paletteId as PaletteId)
    ? (raw.paletteId as PaletteId)
    : DEFAULT_DESIGN.paletteId;
  if (raw.paletteId !== undefined && paletteId !== raw.paletteId) {
    warnings.push(`Unknown palette "${String(raw.paletteId)}" defaulted to ${DEFAULT_DESIGN.paletteId}.`);
  }

  const letterColorMode = VALID_COLOR_MODES.has(raw.letterColorMode as LetterColorMode)
    ? (raw.letterColorMode as LetterColorMode)
    : DEFAULT_DESIGN.letterColorMode;

  const fallbackPalette =
    PALETTE_LIBRARY.find((p) => p.id === paletteId)?.colors ?? PALETTE_LIBRARY[0].colors;

  const letterColors = Array.isArray(raw.letterColors)
    ? raw.letterColors
        .slice(0, MAX_NAME_LENGTH)
        .map((c, idx) => sanitizeHex(c, fallbackPalette[idx % fallbackPalette.length]))
    : [...DEFAULT_DESIGN.letterColors];

  const beadFont = VALID_FONTS.has(raw.beadFont as BeadFontId)
    ? (raw.beadFont as BeadFontId)
    : DEFAULT_DESIGN.beadFont;

  const beadFinish = VALID_FINISHES.has(raw.beadFinish as BeadFinish)
    ? (raw.beadFinish as BeadFinish)
    : DEFAULT_DESIGN.beadFinish;

  const cordPreset = VALID_CORD_PRESETS.has(raw.cordPreset as CordPresetId)
    ? (raw.cordPreset as CordPresetId)
    : DEFAULT_DESIGN.cordPreset;

  const cordKnotStyle = VALID_KNOT_STYLES.has(raw.cordKnotStyle as CordKnotStyle)
    ? (raw.cordKnotStyle as CordKnotStyle)
    : DEFAULT_DESIGN.cordKnotStyle;

  const accentBeadShape = VALID_ACCENT_SHAPES.has(raw.accentBeadShape as AccentBeadShape)
    ? (raw.accentBeadShape as AccentBeadShape)
    : DEFAULT_DESIGN.accentBeadShape;

  const hardwareFinish = VALID_HARDWARE.has(raw.hardwareFinish as HardwareFinish)
    ? (raw.hardwareFinish as HardwareFinish)
    : DEFAULT_DESIGN.hardwareFinish;

  const charmPrimary = VALID_CHARMS.has(raw.charmPrimary as CharmType)
    ? (raw.charmPrimary as CharmType)
    : DEFAULT_DESIGN.charmPrimary;

  const charmSecondary = VALID_CHARMS.has(raw.charmSecondary as CharmType)
    ? (raw.charmSecondary as CharmType)
    : DEFAULT_DESIGN.charmSecondary;

  const tailStyle = VALID_TAILS.has(raw.tailStyle as TailStyle)
    ? (raw.tailStyle as TailStyle)
    : DEFAULT_DESIGN.tailStyle;

  const design: TagDesign = {
    name: sanitizeName(raw.name, DEFAULT_DESIGN.name),
    paletteId,
    letterColorMode,
    letterColors,
    beadFont,
    beadFinish,
    cordPreset,
    cordColor: sanitizeHex(raw.cordColor, DEFAULT_DESIGN.cordColor),
    cordFleckColor: sanitizeHex(raw.cordFleckColor, DEFAULT_DESIGN.cordFleckColor),
    cordKnotStyle,
    tipColor: sanitizeHex(raw.tipColor, DEFAULT_DESIGN.tipColor),
    accentBeadShape,
    accentBeadColor: sanitizeHex(raw.accentBeadColor, DEFAULT_DESIGN.accentBeadColor),
    hardwareFinish,
    charmPrimary,
    charmPrimaryColor: sanitizeHex(raw.charmPrimaryColor, DEFAULT_DESIGN.charmPrimaryColor),
    charmSecondary,
    charmSecondaryColor: sanitizeHex(raw.charmSecondaryColor, DEFAULT_DESIGN.charmSecondaryColor),
    tailStyle,
    glare: typeof raw.glare === 'boolean' ? raw.glare : DEFAULT_DESIGN.glare,
    glareIntensity: Number(
      clamp(raw.glareIntensity ?? DEFAULT_DESIGN.glareIntensity, 0.15, 0.9, DEFAULT_DESIGN.glareIntensity).toFixed(2)
    ),
  };

  return { design, warnings };
}

/**
 * Encodes a beaded keychain TagDesign deterministically as NL2.<base64url>.<CRC32>.
 */
export function encodeDesignCode(design: TagDesign): string {
  const { design: normalized } = normalizeDesign(design);

  const payload: SerializedPayloadV2 = {
    v: 2,
    n: normalized.name,
    pl: normalized.paletteId,
    lm: normalized.letterColorMode,
    lc: normalized.letterColors,
    fn: normalized.beadFont,
    bf: normalized.beadFinish,
    cp: normalized.cordPreset,
    cc: normalized.cordColor,
    cf: normalized.cordFleckColor,
    ck: normalized.cordKnotStyle,
    tc: normalized.tipColor,
    as: normalized.accentBeadShape,
    ac: normalized.accentBeadColor,
    hw: normalized.hardwareFinish,
    c1: normalized.charmPrimary,
    c1c: normalized.charmPrimaryColor,
    c2: normalized.charmSecondary,
    c2c: normalized.charmSecondaryColor,
    ts: normalized.tailStyle,
    gl: normalized.glare ? 1 : 0,
    gi: normalized.glareIntensity,
  };

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  const encodedPayload = bytesToBase64Url(bytes);
  const headerAndBody = `${DESIGN_CODE_PREFIX}${CURRENT_SCHEMA_VERSION}.${encodedPayload}`;
  const checksum = computeChecksum(headerAndBody);
  return `${headerAndBody}.${checksum}`;
}

export interface DecodeSuccess {
  ok: true;
  code: string;
  prefix: 'NL' | 'PLN';
  legacyPrefix: boolean;
  schemaVersion: number;
  checksumExpected: string;
  checksumActual: string;
  payloadBytes: number;
  migrated: boolean;
  warnings: string[];
  design: TagDesign;
  rawPayload: Record<string, unknown>;
}

export interface DecodeFailure {
  ok: false;
  errorCode:
    | 'EMPTY'
    | 'INPUT_TOO_LONG'
    | 'FORMAT_INVALID'
    | 'CHECKSUM_MISMATCH'
    | 'ENCODING_INVALID'
    | 'JSON_INVALID'
    | 'SCHEMA_UNSUPPORTED';
  message: string;
  checksumExpected?: string;
  checksumActual?: string;
}

export type DecodeResult = DecodeSuccess | DecodeFailure;

function migrateV1ToV2(payload: Record<string, unknown>): Partial<TagDesign> {
  const rawName = typeof payload.n === 'string' ? payload.n.trim() : DEFAULT_DESIGN.name;
  const trimmedName = rawName.split(/\s+/)[0]?.slice(0, MAX_NAME_LENGTH) || DEFAULT_DESIGN.name;
  const accent = typeof payload.ac === 'string' && HEX_COLOR_RE.test(payload.ac) ? payload.ac.toUpperCase() : DEFAULT_DESIGN.accentBeadColor;

  return {
    name: trimmedName.toUpperCase(),
    paletteId: 'video-pastel',
    letterColorMode: 'palette',
    letterColors: [...PALETTE_LIBRARY[0].colors],
    beadFont: 'fredoka',
    beadFinish: 'glossy',
    cordPreset: 'cream-sage',
    cordColor: DEFAULT_DESIGN.cordColor,
    cordFleckColor: DEFAULT_DESIGN.cordFleckColor,
    cordKnotStyle: 'braided',
    tipColor: DEFAULT_DESIGN.tipColor,
    accentBeadShape: 'star',
    accentBeadColor: accent,
    hardwareFinish: 'silver',
    charmPrimary: 'none',
    charmPrimaryColor: DEFAULT_DESIGN.charmPrimaryColor,
    charmSecondary: 'none',
    charmSecondaryColor: DEFAULT_DESIGN.charmSecondaryColor,
    tailStyle: 'classic',
    glare: payload.gl === 1 || payload.gl === true,
    glareIntensity: typeof payload.gi === 'number' ? payload.gi : DEFAULT_DESIGN.glareIntensity,
  };
}

function mapPayloadV2ToDesign(payload: Record<string, unknown>): Partial<TagDesign> {
  return {
    name: payload.n as string,
    paletteId: payload.pl as PaletteId,
    letterColorMode: payload.lm as LetterColorMode,
    letterColors: payload.lc as string[],
    beadFont: payload.fn as BeadFontId,
    beadFinish: payload.bf as BeadFinish,
    cordPreset: payload.cp as CordPresetId,
    cordColor: payload.cc as string,
    cordFleckColor: payload.cf as string,
    cordKnotStyle: payload.ck as CordKnotStyle,
    tipColor: payload.tc as string,
    accentBeadShape: payload.as as AccentBeadShape,
    accentBeadColor: payload.ac as string,
    hardwareFinish: payload.hw as HardwareFinish,
    charmPrimary: payload.c1 as CharmType,
    charmPrimaryColor: payload.c1c as string,
    charmSecondary: payload.c2 as CharmType,
    charmSecondaryColor: payload.c2c as string,
    tailStyle: payload.ts as TailStyle,
    glare: payload.gl === 1 || payload.gl === true,
    glareIntensity: payload.gi as number,
  };
}

/**
 * Strictly validates, verifies CRC32, migrates legacy v1 (NL1/PLN1) codes, and reconstructs TagDesign.
 */
export function decodeDesignCode(rawInput: string): DecodeResult {
  if (typeof rawInput !== 'string') {
    return {
      ok: false,
      errorCode: 'FORMAT_INVALID',
      message: 'Design code must be a text string.',
    };
  }

  if (rawInput.length > MAX_DESIGN_CODE_LENGTH) {
    return {
      ok: false,
      errorCode: 'INPUT_TOO_LONG',
      message: `Input exceeds maximum safe length of ${MAX_DESIGN_CODE_LENGTH} characters.`,
    };
  }

  const cleaned = rawInput.replace(/\s+/g, '');
  if (!cleaned) {
    return {
      ok: false,
      errorCode: 'EMPTY',
      message: 'Paste a NameLab design code (NL2., NL1., or legacy PLN1.) to load the design.',
    };
  }

  const parts = cleaned.split('.');
  if (parts.length !== 3) {
    return {
      ok: false,
      errorCode: 'FORMAT_INVALID',
      message: 'Invalid structure. Expected three dot-separated segments: NL2.<payload>.<checksum>.',
    };
  }

  const [prefix, encodedPayload, checksumRaw] = parts;
  const prefixMatch = PREFIX_RE.exec(prefix);
  if (!prefixMatch || !encodedPayload || !/^[0-9A-Fa-f]{8}$/.test(checksumRaw)) {
    return {
      ok: false,
      errorCode: 'FORMAT_INVALID',
      message: 'Code header or checksum format is unrecognized. Verify the full NL2 code was copied.',
    };
  }

  const matchedPrefix = prefixMatch[1] as 'NL' | 'PLN';
  const prefixVersion = Number(prefixMatch[2]);
  if (!Number.isInteger(prefixVersion) || prefixVersion < 1) {
    return {
      ok: false,
      errorCode: 'SCHEMA_UNSUPPORTED',
      message: `Unsupported schema version v${prefixMatch[2]}. Supported versions: v1, v2.`,
    };
  }

  const providedChecksum = checksumRaw.toUpperCase();
  const headerAndBody = `${prefix}.${encodedPayload}`;
  const computedChecksum = computeChecksum(headerAndBody);

  if (providedChecksum !== computedChecksum) {
    return {
      ok: false,
      errorCode: 'CHECKSUM_MISMATCH',
      message: 'Integrity check failed. One or more characters were altered or truncated.',
      checksumExpected: computedChecksum,
      checksumActual: providedChecksum,
    };
  }

  let bytes: Uint8Array;
  try {
    bytes = base64UrlToBytes(encodedPayload);
  } catch {
    return {
      ok: false,
      errorCode: 'ENCODING_INVALID',
      message: 'Payload base64url decoding failed.',
      checksumExpected: computedChecksum,
      checksumActual: providedChecksum,
    };
  }

  let parsed: unknown;
  try {
    const jsonString = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    parsed = JSON.parse(jsonString);
  } catch {
    return {
      ok: false,
      errorCode: 'JSON_INVALID',
      message: 'Decoded payload is not valid UTF-8 JSON.',
      checksumExpected: computedChecksum,
      checksumActual: providedChecksum,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      errorCode: 'JSON_INVALID',
      message: 'Decoded payload must be a JSON object.',
    };
  }

  const payload = { ...(parsed as Record<string, unknown>) };
  const payloadVersion = typeof payload.v === 'number' ? payload.v : prefixVersion;

  if (!Number.isInteger(payloadVersion) || payloadVersion < 1 || payloadVersion > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      errorCode: 'SCHEMA_UNSUPPORTED',
      message: `Unsupported design code schema version v${String(payloadVersion)}. Supported versions: v1 (migrated) and v2.`,
      checksumExpected: computedChecksum,
      checksumActual: providedChecksum,
    };
  }

  const warnings: string[] = [];
  let migrated = false;
  const legacyPrefix = matchedPrefix === 'PLN';

  let mapped: Partial<TagDesign>;
  if (payloadVersion === 1) {
    mapped = migrateV1ToV2(payload);
    migrated = true;
    warnings.push(
      `Legacy ${matchedPrefix}1 flat-card code migrated to the v2 beaded keychain layout (preserved name & accent color). Re-copy to save as NL2.`
    );
  } else {
    mapped = mapPayloadV2ToDesign(payload);
    if (legacyPrefix) {
      warnings.push(
        `Legacy ${matchedPrefix}${prefixVersion} prefix decoded. Re-copying upgrades it to NL2.`
      );
    }
  }

  const { design, warnings: fieldWarnings } = normalizeDesign(mapped);
  warnings.push(...fieldWarnings);

  return {
    ok: true,
    code: `${headerAndBody}.${providedChecksum}`,
    prefix: matchedPrefix,
    legacyPrefix,
    schemaVersion: payloadVersion,
    checksumExpected: computedChecksum,
    checksumActual: providedChecksum,
    payloadBytes: bytes.length,
    migrated,
    warnings,
    design,
    rawPayload: payload,
  };
}

export function getShortRefCode(fullCode: string): string {
  const parts = fullCode.split('.');
  const checksum = parts[2] ?? '00000000';
  return `NL-${checksum.slice(0, 4)}-${checksum.slice(4, 8)}`;
}

export function buildShareUrl(design: TagDesign): string {
  const code = encodeDesignCode(design);
  const origin = window.location.origin;
  const pathname = window.location.pathname;
  return `${origin}${pathname}#/?c=${encodeURIComponent(code)}`;
}

export function extractCodeFromUrl(): string | null {
  try {
    const hash = window.location.hash;
    const hashQueryIdx = hash.indexOf('?');
    if (hashQueryIdx !== -1) {
      const params = new URLSearchParams(hash.slice(hashQueryIdx + 1));
      const c = params.get('c');
      if (c) return c;
    }
    const searchParams = new URLSearchParams(window.location.search);
    return searchParams.get('c');
  } catch {
    return null;
  }
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const clean = hex.replace('#', '');
    const rgb = [0, 2, 4].map((i) => {
      const v = parseInt(clean.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(HEX_COLOR_RE.test(hexA) ? hexA : '#000000');
  const l2 = lum(HEX_COLOR_RE.test(hexB) ? hexB : '#FFFFFF');
  return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
}
