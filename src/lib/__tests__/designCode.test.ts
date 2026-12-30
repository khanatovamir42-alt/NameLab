import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ACCENT_BEAD_OPTIONS,
  BEAD_FONT_OPTIONS,
  CHARM_OPTIONS,
  CORD_PRESETS,
  DEFAULT_DESIGN,
  DESIGN_PRESETS,
  HARDWARE_FINISH_OPTIONS,
  KNOT_STYLE_OPTIONS,
  MAX_NAME_LENGTH,
  PALETTE_LIBRARY,
  TAIL_STYLE_OPTIONS,
  type TagDesign,
} from '../../types/tag';
import {
  computeChecksum,
  decodeDesignCode,
  encodeDesignCode,
  MAX_DESIGN_CODE_LENGTH,
} from '../designCode';
import {
  buildManufacturingJsonSpec,
  buildManufacturingSvg,
} from '../exportTag';

function assertExactRoundTrip(design: TagDesign, label: string) {
  const code = encodeDesignCode(design);
  assert.ok(code.startsWith('NL2.'), `${label}: expected NL2 prefix, got ${code.slice(0, 6)}`);

  const decoded = decodeDesignCode(code);
  assert.equal(decoded.ok, true, `${label}: decode should succeed`);
  if (!decoded.ok) return;

  assert.equal(decoded.prefix, 'NL', `${label}: prefix should be NL`);
  assert.deepEqual(decoded.design, design, `${label}: decoded design must match original exactly`);
}

function buildManualCode(prefix: string, payloadObj: unknown): string {
  const json = JSON.stringify(payloadObj);
  const b64 = Buffer.from(json, 'utf-8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  const body = `${prefix}.${b64}`;
  return `${body}.${computeChecksum(body)}`;
}

describe('NameLab NL2 beaded keychain code engine', () => {
  it('1. encodes and decodes default keychain deterministically', () => {
    const a = encodeDesignCode(DEFAULT_DESIGN);
    const b = encodeDesignCode(DEFAULT_DESIGN);
    assert.equal(a, b);
    assertExactRoundTrip(DEFAULT_DESIGN, 'default-amir');
  });

  it('2. round-trips all curated keychain presets including INSAR', () => {
    for (const preset of DESIGN_PRESETS) {
      assertExactRoundTrip(preset.design, `preset:${preset.id}`);
    }
  });

  it('3. preserves Unicode names (accents, CJK, Cyrillic, Arabic)', () => {
    for (const name of ['SØREN', '高橋花', 'АМИР', 'نور', 'MÁRÍA']) {
      assertExactRoundTrip({ ...DEFAULT_DESIGN, name }, `unicode:${name}`);
    }
  });

  it('4. preserves maximum allowed name length (10 letters)', () => {
    const maxName = 'A'.repeat(MAX_NAME_LENGTH);
    assertExactRoundTrip({ ...DEFAULT_DESIGN, name: maxName }, 'max-length');
  });

  it('5. round-trips every palette, font, knot, tail, accent bead, hardware, and charm', () => {
    for (const p of PALETTE_LIBRARY) {
      assertExactRoundTrip({ ...DEFAULT_DESIGN, paletteId: p.id }, `palette:${p.id}`);
    }
    for (const c of CORD_PRESETS) {
      assertExactRoundTrip(
        {
          ...DEFAULT_DESIGN,
          cordPreset: c.id,
          cordColor: c.cordColor,
          cordFleckColor: c.cordFleckColor,
          tipColor: c.defaultTipColor,
        },
        `cord:${c.id}`
      );
    }
    for (const f of BEAD_FONT_OPTIONS) {
      assertExactRoundTrip({ ...DEFAULT_DESIGN, beadFont: f.id }, `font:${f.id}`);
    }
    for (const k of KNOT_STYLE_OPTIONS) {
      assertExactRoundTrip({ ...DEFAULT_DESIGN, cordKnotStyle: k.id }, `knot:${k.id}`);
    }
    for (const t of TAIL_STYLE_OPTIONS) {
      assertExactRoundTrip({ ...DEFAULT_DESIGN, tailStyle: t.id }, `tail:${t.id}`);
    }
    for (const a of ACCENT_BEAD_OPTIONS) {
      assertExactRoundTrip({ ...DEFAULT_DESIGN, accentBeadShape: a.id }, `accent:${a.id}`);
    }
    for (const h of HARDWARE_FINISH_OPTIONS) {
      assertExactRoundTrip({ ...DEFAULT_DESIGN, hardwareFinish: h.id }, `hw:${h.id}`);
    }
    for (const ch of CHARM_OPTIONS) {
      assertExactRoundTrip(
        { ...DEFAULT_DESIGN, charmPrimary: ch.id, charmSecondary: ch.id },
        `charm:${ch.id}`
      );
    }
  });

  it('6. preserves per-letter custom bead colors exactly', () => {
    const custom: TagDesign = {
      ...DEFAULT_DESIGN,
      name: 'INSAR',
      letterColorMode: 'custom',
      letterColors: ['#94D82D', '#FF922B', '#FFE066', '#F8F9FA', '#A78BFA'],
    };
    assertExactRoundTrip(custom, 'custom-per-letter');
  });

  it('7. rejects corrupted base64, malformed JSON, and non-object payloads', () => {
    const badB64Body = 'NL2.!!!INVALID!!!';
    const r1 = decodeDesignCode(`${badB64Body}.${computeChecksum(badB64Body)}`);
    assert.equal(r1.ok, false);
    if (!r1.ok) assert.equal(r1.errorCode, 'ENCODING_INVALID');

    const badJsonBody = 'NL2.bm90LWpzb24';
    const r2 = decodeDesignCode(`${badJsonBody}.${computeChecksum(badJsonBody)}`);
    assert.equal(r2.ok, false);
    if (!r2.ok) assert.equal(r2.errorCode, 'JSON_INVALID');

    const r3 = decodeDesignCode(buildManualCode('NL2', [1, 2, 3]));
    assert.equal(r3.ok, false);
    if (!r3.ok) assert.equal(r3.errorCode, 'JSON_INVALID');
  });

  it('8. rejects checksum mismatch on single-character tamper', () => {
    const code = encodeDesignCode(DEFAULT_DESIGN);
    const idx = 22;
    const tampered = code.slice(0, idx) + (code[idx] === 'A' ? 'B' : 'A') + code.slice(idx + 1);
    const res = decodeDesignCode(tampered);
    assert.equal(res.ok, false);
    if (!res.ok) assert.equal(res.errorCode, 'CHECKSUM_MISMATCH');
  });

  it('9. rejects unsupported versions (v0, v99)', () => {
    const r0 = decodeDesignCode(buildManualCode('NL0', { v: 0, n: 'OLD' }));
    assert.equal(r0.ok, false);
    if (!r0.ok) assert.equal(r0.errorCode, 'SCHEMA_UNSUPPORTED');

    const r99 = decodeDesignCode(buildManualCode('NL99', { v: 99, n: 'NEW' }));
    assert.equal(r99.ok, false);
    if (!r99.ok) assert.equal(r99.errorCode, 'SCHEMA_UNSUPPORTED');
  });

  it('10. rejects empty, malformed, and excessively long inputs', () => {
    assert.equal(decodeDesignCode('   ').ok, false);
    assert.equal(decodeDesignCode('bad-code').ok, false);
    const huge = `NL2.${'A'.repeat(MAX_DESIGN_CODE_LENGTH + 40)}.12345678`;
    const rh = decodeDesignCode(huge);
    assert.equal(rh.ok, false);
    if (!rh.ok) assert.equal(rh.errorCode, 'INPUT_TOO_LONG');
  });

  it('11. migrates legacy v1 NL1 and PLN1 codes cleanly', () => {
    const legacyNl1 = buildManualCode('NL1', { v: 1, n: 'Elena Vance', ac: '#C9A96E', gl: 1, gi: 0.5 });
    const res1 = decodeDesignCode(legacyNl1);
    assert.equal(res1.ok, true);
    if (res1.ok) {
      assert.equal(res1.migrated, true);
      assert.equal(res1.design.name, 'ELENA');
      assert.equal(res1.design.accentBeadColor, '#C9A96E');
    }

    const legacyPln1 = buildManualCode('PLN1', { v: 1, n: 'Julian Mercer', ac: '#463718', gl: 0, gi: 0.4 });
    const res2 = decodeDesignCode(legacyPln1);
    assert.equal(res2.ok, true);
    if (res2.ok) {
      assert.equal(res2.legacyPrefix, true);
      assert.equal(res2.migrated, true);
      assert.equal(res2.design.name, 'JULIAN');
    }
  });

  it('12. tolerates whitespace wrapping from TikTok DMs', () => {
    const code = encodeDesignCode(DEFAULT_DESIGN);
    const wrapped = `${code.slice(0, 35)}\n  ${code.slice(35, 110)}\r\n${code.slice(110)}`;
    const res = decodeDesignCode(wrapped);
    assert.equal(res.ok, true);
    if (res.ok) assert.deepEqual(res.design, DEFAULT_DESIGN);
  });
});

describe('NameLab keychain manufacturing exports', () => {
  it('exports millimeter SVG with cord path, hardware, and letter bead layers', () => {
    const code = encodeDesignCode(DEFAULT_DESIGN);
    const svg = buildManufacturingSvg(DEFAULT_DESIGN, code, 'front');
    assert.ok(svg.includes('mm"'));
    assert.ok(svg.includes('id="layer-cut-outline"'));
    assert.ok(svg.includes('id="layer-hardware"'));
    assert.ok(svg.includes('id="layer-text"'));
    assert.ok(svg.includes('data-letter="A"'));
    assert.ok(!svg.includes('mix-blend'));
  });

  it('exports complete JSON spec with per-letter filament sequence and honest limitations', () => {
    const code = encodeDesignCode(DEFAULT_DESIGN);
    const spec = buildManufacturingJsonSpec(DEFAULT_DESIGN, code);
    assert.equal(spec.format, 'namelab-keychain-spec');
    assert.equal(spec.physicalDimensions.units, 'mm');
    assert.equal(spec.manufacturingParameters.letterBeadSequence.length, 4);
    assert.equal(spec.visualPreviewParameters.visualOnly, true);
    assert.deepEqual(spec.rawDesign, DEFAULT_DESIGN);
    assert.ok(spec.limitations.some((l) => l.includes('STL')));
  });
});
