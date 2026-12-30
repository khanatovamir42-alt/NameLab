import { resolveLetterColor, type TagDesign } from '../types/tag';

export interface BeadPlacement {
  char: string;
  index: number;
  cx: number;
  cy: number;
  angle: number; // subtle deterministic hand-strung jitter in degrees
  color: string;
}

export interface KeychainLayout {
  viewWidth: number;
  viewHeight: number;
  centerY: number;
  ringCx: number;
  ringCy: number;
  ringOuterR: number;
  knotStartX: number;
  beads: BeadPlacement[];
  knotXs: number[];
  accentCx: number | null;
  spacerCx: number;
  tailStartX: number;
  tailLength: number;
  tailSpread: number;
  hasCharms: boolean;
}

/**
 * Deterministic small rotation so every bead feels genuinely hand-strung
 * like in real life, without random flicker on re-render.
 */
function deterministicTilt(index: number, char: string): number {
  const code = char.charCodeAt(0) || 65;
  const wave = Math.sin(index * 2.1 + code * 0.37);
  return Number((wave * 5.2).toFixed(2));
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return { r: 160, g: 160, b: 160 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

export function shadeHex(hex: string, amount: number): string {
  const { r, g, b } = hexToRgb(hex);
  const clampByte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clampByte(r + amount);
  const ng = clampByte(g + amount);
  const nb = clampByte(b + amount);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`.toUpperCase();
}

export function computeKeychainLayout(design: TagDesign): KeychainLayout {
  const rawChars = Array.from(design.name.trim()).filter((c) => c !== '\n' && c !== '\r');
  const displayChars = rawChars.length > 0 ? rawChars.slice(0, 10) : ['N', 'L'];

  const hasCharms = design.charmPrimary !== 'none' || design.charmSecondary !== 'none';
  const centerY = hasCharms ? 104 : 96;
  const viewHeight = hasCharms ? 242 : 196;

  const ringCx = 56;
  const ringCy = centerY;
  const ringOuterR = 26;
  const knotStartX = 104;

  const beadStep = displayChars.length >= 8 ? 50 : displayChars.length >= 6 ? 54 : 58;
  const startBeadX = knotStartX + 34;

  const beads: BeadPlacement[] = [];
  const knotXs: number[] = [knotStartX];

  let cursor = startBeadX;
  displayChars.forEach((rawChar, index) => {
    const ch = rawChar.toUpperCase();
    const isSpace = ch === ' ';
    if (!isSpace) {
      beads.push({
        char: ch,
        index,
        cx: cursor,
        cy: centerY + Math.sin(index * 1.45) * 1.6,
        angle: deterministicTilt(index, ch),
        color: resolveLetterColor(design, index),
      });
    }
    const knotX = cursor + beadStep * 0.5;
    if (index < displayChars.length - 1) {
      knotXs.push(knotX);
    }
    cursor += beadStep;
  });

  const lastBeadEdge = cursor - beadStep + 26;
  let afterLettersX = lastBeadEdge + 12;

  let accentCx: number | null = null;
  if (design.accentBeadShape !== 'none') {
    accentCx = afterLettersX + 18;
    afterLettersX = accentCx + 24;
  }

  const spacerCx = afterLettersX + 16;
  const tailStartX = spacerCx + 11;
  const tailLength = design.tailStyle === 'short' ? 68 : design.tailStyle === 'split' ? 110 : 102;
  const tailSpread = design.tailStyle === 'split' ? 56 : design.tailStyle === 'short' ? 28 : 42;

  const viewWidth = Math.max(460, tailStartX + tailLength + 54);

  return {
    viewWidth,
    viewHeight,
    centerY,
    ringCx,
    ringCy,
    ringOuterR,
    knotStartX,
    beads,
    knotXs,
    accentCx,
    spacerCx,
    tailStartX,
    tailLength,
    tailSpread,
    hasCharms,
  };
}

export function starPolygonPoints(cx: number, cy: number, outerR: number, innerR: number, pts = 5): string {
  const coords: string[] = [];
  for (let i = 0; i < pts * 2; i++) {
    const angle = (Math.PI * i) / pts - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    coords.push(`${(cx + Math.cos(angle) * r).toFixed(2)},${(cy + Math.sin(angle) * r).toFixed(2)}`);
  }
  return coords.join(' ');
}

export function heartPath(cx: number, cy: number, size: number): string {
  const s = size * 0.52;
  return [
    `M ${cx} ${cy + s * 0.85}`,
    `C ${cx - s * 1.45} ${cy - s * 0.05}, ${cx - s * 1.0} ${cy - s * 1.15}, ${cx} ${cy - s * 0.38}`,
    `C ${cx + s * 1.0} ${cy - s * 1.15}, ${cx + s * 1.45} ${cy - s * 0.05}, ${cx} ${cy + s * 0.85}`,
    'Z',
  ].join(' ');
}
