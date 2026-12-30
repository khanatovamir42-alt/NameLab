import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  DESIGN_PRESETS,
  getKeychainDimensionsMm,
  type DesignPreset,
  type TagDesign,
} from '../types/tag';
import { encodeDesignCode, getShortRefCode } from '../lib/designCode';
import { NameTagSvg } from './NameTagSvg';
import { MagneticButton } from './MagneticButton';

interface PresetsViewProps {
  onApplyPreset: (design: TagDesign, label: string) => void;
}

export function PresetsView({ onApplyPreset }: PresetsViewProps) {
  const categories = ['All', ...Array.from(new Set(DESIGN_PRESETS.map((p) => p.category)))];
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filtered: DesignPreset[] =
    selectedCategory === 'All'
      ? DESIGN_PRESETS
      : DESIGN_PRESETS.filter((p) => p.category === selectedCategory);

  return (
    <section className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="text-[clamp(1.85rem,3vw,2.5rem)] font-bold tracking-[-0.03em] text-[#141416] text-balance leading-tight">
            Ready-to-edit keychain editions
          </h1>
          <p className="mt-2.5 text-[15px] text-[#52525B] leading-relaxed">
            Pick a signature beaded cord combination, swap in your name, and tweak every bead color and charm.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#E9E9E4] overflow-x-auto max-w-full">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-white text-[#141416] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[#52525B] hover:text-[#141416]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((preset) => {
          const dims = getKeychainDimensionsMm(preset.design);
          const refCode = getShortRefCode(encodeDesignCode(preset.design));

          return (
            <article
              key={preset.id}
              className="group bg-white border border-[#E2E2DC] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="studio-stage-light border-b border-[#EAEAE5] px-4 py-7 flex items-center justify-center min-h-[195px]">
                <div
                  className="w-full max-w-[360px] transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  style={{
                    filter: 'drop-shadow(0 12px 16px rgba(15,18,24,0.16))',
                  }}
                >
                  <NameTagSvg design={preset.design} refCode={refCode} />
                </div>
              </div>

              <div className="p-5 flex flex-col gap-3 flex-1">
                <div className="flex items-center gap-2 text-xs text-[#71717A]">
                  <span>{preset.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">~{dims.widthMm} mm</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{dims.letterCount} beads</span>
                </div>

                <h2 className="text-base font-semibold text-[#141416]">{preset.label}</h2>
                <p className="text-[13px] text-[#52525B] leading-relaxed flex-1">
                  {preset.description}
                </p>

                <div className="pt-3 border-t border-[#F0F0EB] flex items-center justify-between gap-3">
                  <span className="text-[11px] font-mono text-[#71717A] tabular-nums">
                    {refCode}
                  </span>
                  <MagneticButton
                    variant="secondary"
                    size="sm"
                    onClick={() => onApplyPreset(preset.design, preset.label)}
                  >
                    <span>Load Edition</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </MagneticButton>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
