export type PaletteId =
  | 'video-pastel'
  | 'candy-pop'
  | 'ocean-breeze'
  | 'berry-sorbet'
  | 'sunset-clay'
  | 'mono-studio';

export type LetterColorMode = 'palette' | 'custom';

export type BeadFontId = 'fredoka' | 'baloo' | 'nunito' | 'archivo';

export type CordPresetId =
  | 'cream-sage'
  | 'cream-gold'
  | 'ivory-sky'
  | 'blush-white'
  | 'mint-cream'
  | 'charcoal-silver'
  | 'custom';

export type CordKnotStyle = 'braided' | 'twisted' | 'beads';

export type AccentBeadShape = 'star' | 'heart' | 'flower' | 'disc' | 'none';

export type HardwareFinish = 'silver' | 'gold' | 'rose-gold' | 'black';

export type CharmType = 'none' | 'bell' | 'figurine' | 'heart' | 'star' | 'flower';

export type BeadFinish = 'glossy' | 'silk' | 'matte';

export type TailStyle = 'classic' | 'short' | 'split';

export type StudioBackdrop = 'light' | 'stone' | 'dark';

export type AppRoute = 'customise' | 'presets' | 'how-it-works';

export const MAX_NAME_LENGTH = 10;

/**
 * Approximate SVG user units per physical millimeter for the beaded keychain layout.
 * Letter bead height ~18mm, depth ~7mm, total width scales dynamically with letter count.
 */
export const PX_PER_MM = 4;

export interface TagDesign {
  name: string; // 1–10 letters displayed as individual 3D-printed beads
  paletteId: PaletteId;
  letterColorMode: LetterColorMode;
  letterColors: string[]; // Custom per-letter #RRGGBB colors
  beadFont: BeadFontId;
  beadFinish: BeadFinish; // Visual-only lighting preset
  cordPreset: CordPresetId;
  cordColor: string; // #RRGGBB main braided rope color
  cordFleckColor: string; // #RRGGBB fleck stitch color woven into rope
  cordKnotStyle: CordKnotStyle;
  tipColor: string; // #RRGGBB conical cord-end caps
  accentBeadShape: AccentBeadShape;
  accentBeadColor: string; // #RRGGBB end charm bead before metallic spacer
  hardwareFinish: HardwareFinish;
  charmPrimary: CharmType;
  charmPrimaryColor: string; // #RRGGBB
  charmSecondary: CharmType;
  charmSecondaryColor: string; // #RRGGBB
  tailStyle: TailStyle;
  glare: boolean; // Visual-only preview parameter
  glareIntensity: number; // Visual-only preview parameter (0.15 to 0.9)
}

export interface PaletteSpec {
  id: PaletteId;
  label: string;
  colors: string[];
  description: string;
}

export const PALETTE_LIBRARY: PaletteSpec[] = [
  {
    id: 'video-pastel',
    label: 'Pastel Pop',
    colors: ['#FF922B', '#A78BFA', '#94D82D', '#FFE066', '#91C8F6', '#F8F9FA'],
    description: 'Signature orange, lavender, lime, butter yellow, and soft sky beads',
  },
  {
    id: 'candy-pop',
    label: 'Candy Mix',
    colors: ['#FF6B9D', '#74C0FC', '#FFE066', '#B197FC', '#63E6BE', '#FFA94D'],
    description: 'Bright playful bubblegum rainbow mix',
  },
  {
    id: 'ocean-breeze',
    label: 'Ocean Breeze',
    colors: ['#4DABF7', '#38D9A9', '#A5D8FF', '#748FFC', '#E3FAFC', '#66D9E8'],
    description: 'Cool coastal blues, aqua, and fresh seafoam',
  },
  {
    id: 'berry-sorbet',
    label: 'Berry Sorbet',
    colors: ['#F06595', '#CC5DE8', '#FFA8A8', '#E599F7', '#FCC2D7', '#FF8787'],
    description: 'Sweet strawberry, lilac, and soft peach hues',
  },
  {
    id: 'sunset-clay',
    label: 'Sunny Citrus',
    colors: ['#FF6B35', '#FFD43B', '#FF8787', '#FFA94D', '#FFE8CC', '#F76707'],
    description: 'Warm tangerine, honey yellow, and coral tones',
  },
  {
    id: 'mono-studio',
    label: 'Cloud & Ink',
    colors: ['#F8F9FA', '#343A40', '#CED4DA', '#495057', '#E9ECEF', '#212529'],
    description: 'Clean neutral monochrome studio pairing',
  },
];

export interface CordPresetSpec {
  id: Exclude<CordPresetId, 'custom'>;
  label: string;
  cordColor: string;
  cordFleckColor: string;
  defaultTipColor: string;
}

export const CORD_PRESETS: CordPresetSpec[] = [
  {
    id: 'cream-sage',
    label: 'Cream & Sage',
    cordColor: '#F3F1EA',
    cordFleckColor: '#9FB159',
    defaultTipColor: '#F4F3EE',
  },
  {
    id: 'cream-gold',
    label: 'Cream & Lemon',
    cordColor: '#F4F1EA',
    cordFleckColor: '#DFB62B',
    defaultTipColor: '#F5DF4D',
  },
  {
    id: 'ivory-sky',
    label: 'Ivory & Sky',
    cordColor: '#F1F3F5',
    cordFleckColor: '#74B9FF',
    defaultTipColor: '#A5D8FF',
  },
  {
    id: 'blush-white',
    label: 'Blush & Pearl',
    cordColor: '#FCE4EC',
    cordFleckColor: '#F48FB1',
    defaultTipColor: '#F8BBD0',
  },
  {
    id: 'mint-cream',
    label: 'Mint & Cream',
    cordColor: '#E6F5EF',
    cordFleckColor: '#63C29F',
    defaultTipColor: '#B2F2BB',
  },
  {
    id: 'charcoal-silver',
    label: 'Charcoal & Silver',
    cordColor: '#2B2D31',
    cordFleckColor: '#9CA3AF',
    defaultTipColor: '#1F2124',
  },
];

export const BEAD_COLOR_SWATCHES: { label: string; hex: string }[] = [
  { label: 'Orange', hex: '#FF922B' },
  { label: 'Lavender', hex: '#A78BFA' },
  { label: 'Lime', hex: '#94D82D' },
  { label: 'Butter Yellow', hex: '#FFE066' },
  { label: 'Sky Blue', hex: '#91C8F6' },
  { label: 'Cloud White', hex: '#F8F9FA' },
  { label: 'Bubblegum', hex: '#FF6B9D' },
  { label: 'Mint', hex: '#63E6BE' },
  { label: 'Coral', hex: '#FF6B6B' },
  { label: 'Violet', hex: '#7048E8' },
  { label: 'Cobalt', hex: '#3B5BDB' },
  { label: 'Charcoal', hex: '#2B2D31' },
];

export const TIP_COLOR_SWATCHES: { label: string; hex: string }[] = [
  { label: 'White', hex: '#F4F3EE' },
  { label: 'Sunny Yellow', hex: '#F5DF4D' },
  { label: 'Sky Blue', hex: '#91C8F6' },
  { label: 'Lavender', hex: '#B197FC' },
  { label: 'Pink', hex: '#FF87AB' },
  { label: 'Mint', hex: '#7AE582' },
  { label: 'Black', hex: '#222428' },
];

export const BEAD_FONT_OPTIONS: {
  id: BeadFontId;
  label: string;
  family: string;
  weight: number;
  styleNote: string;
}[] = [
  {
    id: 'fredoka',
    label: 'Fredoka',
    family: '"Fredoka", "Nunito", system-ui, sans-serif',
    weight: 700,
    styleNote: 'Puffy rounded',
  },
  {
    id: 'baloo',
    label: 'Baloo 2',
    family: '"Baloo 2", "Fredoka", system-ui, sans-serif',
    weight: 800,
    styleNote: 'Chunky bubble',
  },
  {
    id: 'nunito',
    label: 'Nunito',
    family: '"Nunito", system-ui, sans-serif',
    weight: 900,
    styleNote: 'Soft geometric',
  },
  {
    id: 'archivo',
    label: 'Archivo',
    family: '"Archivo", system-ui, sans-serif',
    weight: 800,
    styleNote: 'Bold block',
  },
];

export const HARDWARE_FINISH_OPTIONS: {
  id: HardwareFinish;
  label: string;
  light: string;
  mid: string;
  dark: string;
}[] = [
  { id: 'silver', label: 'Silver', light: '#F4F6F9', mid: '#B9C0CA', dark: '#656C78' },
  { id: 'gold', label: 'Gold', light: '#FFF2B2', mid: '#D4A843', dark: '#8A6418' },
  { id: 'rose-gold', label: 'Rose Gold', light: '#FCDCD3', mid: '#D69482', dark: '#8E5345' },
  { id: 'black', label: 'Gunmetal', light: '#6B7280', mid: '#2E323A', dark: '#111317' },
];

export const ACCENT_BEAD_OPTIONS: { id: AccentBeadShape; label: string }[] = [
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'flower', label: 'Flower' },
  { id: 'disc', label: 'Disc' },
  { id: 'none', label: 'None' },
];

export const CHARM_OPTIONS: { id: CharmType; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'bell', label: 'Jingle Bell' },
  { id: 'figurine', label: 'Buddy Charm' },
  { id: 'heart', label: 'Mini Heart' },
  { id: 'star', label: 'Mini Star' },
  { id: 'flower', label: 'Mini Daisy' },
];

export const KNOT_STYLE_OPTIONS: { id: CordKnotStyle; label: string; note: string }[] = [
  { id: 'braided', label: 'Braided Knots', note: 'Snug macramé spacer knots' },
  { id: 'twisted', label: 'Open Twist', note: 'Visible dual twisted rope' },
  { id: 'beads', label: 'Pearl Spacers', note: 'Small round cord beads' },
];

export const TAIL_STYLE_OPTIONS: { id: TailStyle; label: string }[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'short', label: 'Short' },
  { id: 'split', label: 'Wide V' },
];

export const DEFAULT_DESIGN: TagDesign = {
  name: 'AMIR',
  paletteId: 'video-pastel',
  letterColorMode: 'custom',
  letterColors: ['#FF922B', '#A78BFA', '#94D82D', '#FFE066'],
  beadFont: 'fredoka',
  beadFinish: 'glossy',
  cordPreset: 'cream-sage',
  cordColor: '#F3F1EA',
  cordFleckColor: '#9FB159',
  cordKnotStyle: 'braided',
  tipColor: '#F4F3EE',
  accentBeadShape: 'star',
  accentBeadColor: '#A9C8F5',
  hardwareFinish: 'silver',
  charmPrimary: 'bell',
  charmPrimaryColor: '#A62C1E',
  charmSecondary: 'figurine',
  charmSecondaryColor: '#8CE99A',
  tailStyle: 'classic',
  glare: true,
  glareIntensity: 0.45,
};

export interface DesignPreset {
  id: string;
  label: string;
  category: string;
  description: string;
  design: TagDesign;
}

export const DESIGN_PRESETS: DesignPreset[] = [
  {
    id: 'amir-classic',
    label: 'Pastel Pop + Bell',
    category: 'Signature',
    description: 'Braided cream & sage cord with orange, lavender, lime, and yellow letters, blue star bead, red bell, and white buddy charm.',
    design: DEFAULT_DESIGN,
  },
  {
    id: 'insar-sunny',
    label: 'Sunny Star Keychain',
    category: 'Signature',
    description: 'Clean charm-free braided rope with lime, orange, yellow, white, and purple beads, violet star, and bright yellow tips.',
    design: {
      name: 'INSAR',
      paletteId: 'video-pastel',
      letterColorMode: 'custom',
      letterColors: ['#94D82D', '#FF922B', '#FFE066', '#F8F9FA', '#A78BFA'],
      beadFont: 'fredoka',
      beadFinish: 'glossy',
      cordPreset: 'cream-gold',
      cordColor: '#F4F1EA',
      cordFleckColor: '#DFB62B',
      cordKnotStyle: 'braided',
      tipColor: '#F5DF4D',
      accentBeadShape: 'star',
      accentBeadColor: '#6741D9',
      hardwareFinish: 'silver',
      charmPrimary: 'none',
      charmPrimaryColor: '#A62C1E',
      charmSecondary: 'none',
      charmSecondaryColor: '#8CE99A',
      tailStyle: 'classic',
      glare: true,
      glareIntensity: 0.48,
    },
  },
  {
    id: 'maya-berry',
    label: 'Berry Sorbet',
    category: 'Pastel',
    description: 'Soft pink, lilac, and peach letter beads on blush cord with heart accent bead and gold hardware.',
    design: {
      name: 'MAYA',
      paletteId: 'berry-sorbet',
      letterColorMode: 'palette',
      letterColors: ['#F06595', '#CC5DE8', '#FFA8A8', '#E599F7'],
      beadFont: 'baloo',
      beadFinish: 'glossy',
      cordPreset: 'blush-white',
      cordColor: '#FCE4EC',
      cordFleckColor: '#F48FB1',
      cordKnotStyle: 'braided',
      tipColor: '#F8BBD0',
      accentBeadShape: 'heart',
      accentBeadColor: '#FF6B9D',
      hardwareFinish: 'gold',
      charmPrimary: 'heart',
      charmPrimaryColor: '#FF6B9D',
      charmSecondary: 'bell',
      charmSecondaryColor: '#E6B800',
      tailStyle: 'classic',
      glare: true,
      glareIntensity: 0.5,
    },
  },
  {
    id: 'leo-ocean',
    label: 'Ocean Splash',
    category: 'Cool',
    description: 'Coastal blue and aqua puffy beads on ivory & sky flecked cord with a mini star charm.',
    design: {
      name: 'LEO',
      paletteId: 'ocean-breeze',
      letterColorMode: 'palette',
      letterColors: ['#4DABF7', '#38D9A9', '#748FFC'],
      beadFont: 'fredoka',
      beadFinish: 'silk',
      cordPreset: 'ivory-sky',
      cordColor: '#F1F3F5',
      cordFleckColor: '#74B9FF',
      cordKnotStyle: 'braided',
      tipColor: '#A5D8FF',
      accentBeadShape: 'star',
      accentBeadColor: '#3B5BDB',
      hardwareFinish: 'silver',
      charmPrimary: 'star',
      charmPrimaryColor: '#4DABF7',
      charmSecondary: 'none',
      charmSecondaryColor: '#8CE99A',
      tailStyle: 'split',
      glare: true,
      glareIntensity: 0.42,
    },
  },
  {
    id: 'chloe-daisy',
    label: 'Mint Garden',
    category: 'Pastel',
    description: 'Candy-pastel letter beads paired with mint rope, daisy end bead, and a cute mini daisy charm.',
    design: {
      name: 'CHLOE',
      paletteId: 'candy-pop',
      letterColorMode: 'palette',
      letterColors: ['#63E6BE', '#FF6B9D', '#FFE066', '#B197FC', '#74C0FC'],
      beadFont: 'nunito',
      beadFinish: 'glossy',
      cordPreset: 'mint-cream',
      cordColor: '#E6F5EF',
      cordFleckColor: '#63C29F',
      cordKnotStyle: 'beads',
      tipColor: '#B2F2BB',
      accentBeadShape: 'flower',
      accentBeadColor: '#FF87AB',
      hardwareFinish: 'rose-gold',
      charmPrimary: 'flower',
      charmPrimaryColor: '#FFE066',
      charmSecondary: 'figurine',
      charmSecondaryColor: '#74C0FC',
      tailStyle: 'classic',
      glare: true,
      glareIntensity: 0.44,
    },
  },
  {
    id: 'noir-minimal',
    label: 'Cloud & Charcoal',
    category: 'Minimal',
    description: 'Crisp high-contrast monochrome beads on charcoal cord with gunmetal split ring.',
    design: {
      name: 'ZACK',
      paletteId: 'mono-studio',
      letterColorMode: 'palette',
      letterColors: ['#F8F9FA', '#495057', '#CED4DA', '#343A40'],
      beadFont: 'archivo',
      beadFinish: 'matte',
      cordPreset: 'charcoal-silver',
      cordColor: '#2B2D31',
      cordFleckColor: '#9CA3AF',
      cordKnotStyle: 'twisted',
      tipColor: '#1F2124',
      accentBeadShape: 'disc',
      accentBeadColor: '#CED4DA',
      hardwareFinish: 'black',
      charmPrimary: 'none',
      charmPrimaryColor: '#222428',
      charmSecondary: 'none',
      charmSecondaryColor: '#9CA3AF',
      tailStyle: 'short',
      glare: false,
      glareIntensity: 0.3,
    },
  },
];

export function getBeadFontSpec(font: BeadFontId) {
  return BEAD_FONT_OPTIONS.find((f) => f.id === font) ?? BEAD_FONT_OPTIONS[0];
}

export function getPaletteSpec(paletteId: PaletteId): PaletteSpec {
  return PALETTE_LIBRARY.find((p) => p.id === paletteId) ?? PALETTE_LIBRARY[0];
}

export function getHardwareSpec(finish: HardwareFinish) {
  return HARDWARE_FINISH_OPTIONS.find((h) => h.id === finish) ?? HARDWARE_FINISH_OPTIONS[0];
}

/**
 * Resolves the exact color of letter bead at index `i`.
 */
export function resolveLetterColor(design: TagDesign, index: number): string {
  if (design.letterColorMode === 'custom' && design.letterColors[index]) {
    return design.letterColors[index];
  }
  const palette = getPaletteSpec(design.paletteId);
  return palette.colors[index % palette.colors.length];
}

/**
 * Computes physical dimensions in mm for the beaded keychain assembly.
 */
export function getKeychainDimensionsMm(design: TagDesign): {
  widthMm: number;
  heightMm: number;
  beadHeightMm: number;
  beadDepthMm: number;
  letterCount: number;
} {
  const letters = Math.max(1, design.name.replace(/\s+/g, '').length);
  const ringAndLoopMm = 20;
  const letterPitchMm = 14.5; // ~11mm bead + 3.5mm braided knot
  const accentMm = design.accentBeadShape === 'none' ? 0 : 10;
  const spacerAndTailMm = design.tailStyle === 'short' ? 28 : 40;
  const widthMm = Math.round(ringAndLoopMm + letters * letterPitchMm + accentMm + spacerAndTailMm);
  const hasCharms = design.charmPrimary !== 'none' || design.charmSecondary !== 'none';
  const heightMm = hasCharms ? 46 : 32;
  return {
    widthMm,
    heightMm,
    beadHeightMm: 16,
    beadDepthMm: 7.5,
    letterCount: letters,
  };
}
