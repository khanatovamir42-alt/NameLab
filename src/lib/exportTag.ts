import {
  ACCENT_BEAD_OPTIONS,
  BEAD_FONT_OPTIONS,
  CHARM_OPTIONS,
  CORD_PRESETS,
  getBeadFontSpec,
  getHardwareSpec,
  getKeychainDimensionsMm,
  getPaletteSpec,
  HARDWARE_FINISH_OPTIONS,
  KNOT_STYLE_OPTIONS,
  PALETTE_LIBRARY,
  PX_PER_MM,
  TAIL_STYLE_OPTIONS,
  type TagDesign,
} from '../types/tag';
import { CURRENT_SCHEMA_VERSION, getShortRefCode } from './designCode';
import {
  computeKeychainLayout,
  heartPath,
  shadeHex,
  starPolygonPoints,
} from './tagGeometry';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Generates a pure, millimeter-accurate 2D SVG layout sheet of the beaded keychain assembly
 * with semantic layer groups and no preview glare or drop shadows.
 */
export function buildManufacturingSvg(
  design: TagDesign,
  code: string,
  side: 'front' | 'back' = 'front'
): string {
  const layout = computeKeychainLayout(design);
  const dims = getKeychainDimensionsMm(design);
  const fontSpec = getBeadFontSpec(design.beadFont);
  const hw = getHardwareSpec(design.hardwareFinish);
  const refCode = getShortRefCode(code);
  const widthMm = Number((layout.viewWidth / PX_PER_MM).toFixed(1));
  const heightMm = Number((layout.viewHeight / PX_PER_MM).toFixed(1));
  const scaleFactor = (1 / PX_PER_MM).toFixed(8);

  const beadSvg = layout.beads
    .map((b) => {
      const charDisplay = escapeXml(b.char);
      const transform =
        side === 'back'
          ? `translate(${b.cx.toFixed(1)}, ${b.cy.toFixed(1)}) scale(-1,1) rotate(${b.angle})`
          : `translate(${b.cx.toFixed(1)}, ${b.cy.toFixed(1)}) rotate(${b.angle})`;
      const fill = side === 'back' ? shadeHex(b.color, -24) : b.color;
      return `      <g transform="${transform}" data-letter="${charDisplay}" data-color="${b.color}">
        <text x="0" y="21" text-anchor="middle" font-family="${escapeXml(fontSpec.family)}" font-size="60" font-weight="${fontSpec.weight}" fill="${fill}" stroke="${shadeHex(b.color, -45)}" stroke-width="1.2" paint-order="stroke fill">${charDisplay}</text>
      </g>`;
    })
    .join('\n');

  let accentXml = '';
  if (layout.accentCx !== null && design.accentBeadShape !== 'none') {
    const ax = layout.accentCx;
    const ay = layout.centerY;
    if (design.accentBeadShape === 'star') {
      accentXml = `<polygon points="${starPolygonPoints(ax, ay, 18, 8.5, 5)}" fill="${design.accentBeadColor}" stroke="${shadeHex(design.accentBeadColor, -40)}" stroke-width="1"/>`;
    } else if (design.accentBeadShape === 'heart') {
      accentXml = `<path d="${heartPath(ax, ay, 28)}" fill="${design.accentBeadColor}" stroke="${shadeHex(design.accentBeadColor, -40)}" stroke-width="1"/>`;
    } else if (design.accentBeadShape === 'flower') {
      accentXml = `<circle cx="${ax}" cy="${ay}" r="14" fill="${design.accentBeadColor}" stroke="${shadeHex(design.accentBeadColor, -40)}" stroke-width="1"/>`;
    } else {
      accentXml = `<circle cx="${ax}" cy="${ay}" r="13" fill="${design.accentBeadColor}" stroke="${shadeHex(design.accentBeadColor, -40)}" stroke-width="1"/>`;
    }
  }

  const tailTopEnd = { x: layout.tailStartX + layout.tailLength, y: layout.centerY - layout.tailSpread * 0.56 };
  const tailBotEnd = { x: layout.tailStartX + layout.tailLength * 0.94, y: layout.centerY + layout.tailSpread * 0.62 };

  const desc = [
    `NameLab 2D Beaded Keychain Reference (${refCode}, ${side} view).`,
    `Approx assembled size: ${dims.widthMm}mm x ${dims.heightMm}mm; bead height ~${dims.beadHeightMm}mm; bead depth ~${dims.beadDepthMm}mm.`,
    `Font: ${fontSpec.label} (weight ${fontSpec.weight}).`,
    `Bead sequence: ${layout.beads.map((b) => `${b.char}(${b.color})`).join(', ')}.`,
    `Note: 2D SVG assembly reference only — live <text> elements require font installation or path conversion in CAD/slicer software. Does not include STL/3MF 3D-printable mesh files.`,
  ].join(' ');

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${widthMm}mm" height="${heightMm}mm" viewBox="0 0 ${widthMm} ${heightMm}">`,
    `  <title>${escapeXml(`NameLab ${refCode} (${design.name} keychain, ${side})`)}</title>`,
    `  <desc>${escapeXml(desc)}</desc>`,
    `  <g id="namelab-keychain-mm" transform="scale(${scaleFactor})">`,
    `    <g id="layer-cut-outline" data-layer="cord-path" fill="none" stroke="${design.cordColor}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">`,
    `      <path d="M ${layout.ringCx + 16} ${layout.centerY - 12} C ${layout.ringCx + 44} ${layout.centerY - 22}, ${layout.knotStartX - 10} ${layout.centerY - 10}, ${layout.knotStartX} ${layout.centerY} H ${layout.spacerCx}"/>`,
    `      <path d="M ${layout.ringCx + 16} ${layout.centerY + 12} C ${layout.ringCx + 44} ${layout.centerY + 22}, ${layout.knotStartX - 10} ${layout.centerY + 10}, ${layout.knotStartX} ${layout.centerY}"/>`,
    `      <path d="M ${layout.tailStartX} ${layout.centerY - 4} Q ${layout.tailStartX + layout.tailLength * 0.45} ${layout.centerY - 14}, ${tailTopEnd.x} ${tailTopEnd.y}"/>`,
    `      <path d="M ${layout.tailStartX} ${layout.centerY + 4} Q ${layout.tailStartX + layout.tailLength * 0.45} ${layout.centerY + 18}, ${tailBotEnd.x} ${tailBotEnd.y}"/>`,
    `    </g>`,
    `    <g id="layer-hardware" data-layer="hardware">`,
    `      <circle cx="${layout.ringCx}" cy="${layout.ringCy}" r="${layout.ringOuterR}" fill="none" stroke="${hw.mid}" stroke-width="6.5"/>`,
    `      <circle cx="${layout.spacerCx}" cy="${layout.centerY}" r="11.5" fill="${hw.mid}" stroke="${hw.dark}" stroke-width="1"/>`,
    `      <circle cx="${tailTopEnd.x}" cy="${tailTopEnd.y}" r="8" fill="${design.tipColor}" stroke="${shadeHex(design.tipColor, -40)}" stroke-width="1"/>`,
    `      <circle cx="${tailBotEnd.x}" cy="${tailBotEnd.y}" r="8" fill="${design.tipColor}" stroke="${shadeHex(design.tipColor, -40)}" stroke-width="1"/>`,
    `    </g>`,
    `    <g id="layer-text" data-layer="letter-beads">`,
    beadSvg,
    `    </g>`,
    accentXml ? `    <g id="layer-emblem" data-layer="accent-bead">${accentXml}</g>` : '',
    `  </g>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function downloadManufacturingSvg(
  design: TagDesign,
  code: string,
  side: 'front' | 'back' = 'front'
) {
  const xml = buildManufacturingSvg(design, code, side);
  const ref = getShortRefCode(code).toLowerCase();
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `namelab-${ref}-${side}-manufacturing.svg`);
}

export function buildManufacturingJsonSpec(design: TagDesign, code: string) {
  const layout = computeKeychainLayout(design);
  const dims = getKeychainDimensionsMm(design);
  const paletteSpec = getPaletteSpec(design.paletteId);
  const fontSpec = BEAD_FONT_OPTIONS.find((f) => f.id === design.beadFont) ?? BEAD_FONT_OPTIONS[0];
  const hwSpec = HARDWARE_FINISH_OPTIONS.find((h) => h.id === design.hardwareFinish) ?? HARDWARE_FINISH_OPTIONS[0];
  const cordSpec = CORD_PRESETS.find((c) => c.id === design.cordPreset);
  const knotSpec = KNOT_STYLE_OPTIONS.find((k) => k.id === design.cordKnotStyle);
  const accentSpec = ACCENT_BEAD_OPTIONS.find((a) => a.id === design.accentBeadShape);
  const tailSpec = TAIL_STYLE_OPTIONS.find((t) => t.id === design.tailStyle);
  const charm1 = CHARM_OPTIONS.find((c) => c.id === design.charmPrimary);
  const charm2 = CHARM_OPTIONS.find((c) => c.id === design.charmSecondary);
  const refCode = getShortRefCode(code);

  return {
    format: 'namelab-keychain-spec',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    referenceCode: refCode,
    designCode: code,
    generatedAt: new Date().toISOString(),
    physicalDimensions: {
      units: 'mm',
      pxPerMm: PX_PER_MM,
      estimatedTotalLengthMm: dims.widthMm,
      estimatedHeightMm: dims.heightMm,
      nominalBeadHeightMm: dims.beadHeightMm,
      nominalBeadDepthMm: dims.beadDepthMm,
      letterCount: dims.letterCount,
    },
    manufacturingParameters: {
      customerName: design.name,
      letterBeadSequence: layout.beads.map((b) => ({
        position: b.index + 1,
        character: b.char,
        filamentColorHex: b.color,
      })),
      beadFont: {
        id: design.beadFont,
        family: fontSpec.label,
        weight: fontSpec.weight,
      },
      cord: {
        preset: design.cordPreset,
        presetLabel: cordSpec?.label ?? 'Custom',
        baseColorHex: design.cordColor,
        fleckColorHex: design.cordFleckColor,
        knotStyle: { id: design.cordKnotStyle, label: knotSpec?.label ?? design.cordKnotStyle },
        tailStyle: { id: design.tailStyle, label: tailSpec?.label ?? design.tailStyle },
        endTipColorHex: design.tipColor,
      },
      accentBead: {
        shape: { id: design.accentBeadShape, label: accentSpec?.label ?? design.accentBeadShape },
        colorHex: design.accentBeadColor,
      },
      hardware: {
        finish: { id: design.hardwareFinish, label: hwSpec.label },
        includesSplitKeyring: true,
        includesRoundSpacerBead: true,
      },
      hangingCharms: [
        ...(design.charmPrimary !== 'none'
          ? [{ slot: 'primary', type: design.charmPrimary, label: charm1?.label, colorHex: design.charmPrimaryColor }]
          : []),
        ...(design.charmSecondary !== 'none'
          ? [{ slot: 'secondary', type: design.charmSecondary, label: charm2?.label, colorHex: design.charmSecondaryColor }]
          : []),
      ],
      palette: {
        id: paletteSpec.id,
        label: paletteSpec.label,
        mode: design.letterColorMode,
        availablePalettes: PALETTE_LIBRARY.map((p) => p.id),
      },
    },
    visualPreviewParameters: {
      visualOnly: true,
      note: 'Used exclusively for the interactive 3D web preview lighting; omitted from 2D manufacturing SVG.',
      beadFinishAppearance: design.beadFinish,
      specularGlareEnabled: design.glare,
      specularGlareIntensity: design.glareIntensity,
    },
    rawDesign: design,
    limitations: [
      '2D SVG and JSON exports are assembly guides and 2D layout geometry only.',
      'This web application does not generate STL or 3MF 3D-printable letter-bead mesh files directly.',
      'Assembled cord lengths and bead dimensions are nominal estimates; verify tolerances against your actual cord diameter and printer profile.',
    ],
  };
}

export function downloadJsonSpec(design: TagDesign, code: string) {
  const payload = buildManufacturingJsonSpec(design, code);
  const ref = getShortRefCode(code).toLowerCase();
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  triggerDownload(blob, `namelab-${ref}-spec.json`);
}

export async function downloadPngFile(
  design: TagDesign,
  code: string,
  side: 'front' | 'back' = 'front',
  scale = 3
): Promise<boolean> {
  const layout = computeKeychainLayout(design);
  const width = Math.round(layout.viewWidth * scale * 0.7);
  const height = Math.round(layout.viewHeight * scale * 0.7);
  const widthMm = Number((layout.viewWidth / PX_PER_MM).toFixed(1));
  const heightMm = Number((layout.viewHeight / PX_PER_MM).toFixed(1));

  try {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const xml = buildManufacturingSvg(design, code, side)
      .replace(`width="${widthMm}mm"`, `width="${width}"`)
      .replace(`height="${heightMm}mm"`, `height="${height}"`);

    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.crossOrigin = 'anonymous';

    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('PNG rasterization failed'));
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(url);
      return false;
    }

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);

    const pngBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
    );
    if (!pngBlob) return false;

    const ref = getShortRefCode(code).toLowerCase();
    triggerDownload(pngBlob, `namelab-${ref}-${side}.png`);
    return true;
  } catch {
    return false;
  }
}
