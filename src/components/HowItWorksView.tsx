import { ArrowRight } from 'lucide-react';
import { MagneticButton } from './MagneticButton';

interface HowItWorksViewProps {
  onStartCustomising: () => void;
}

const STEPS = [
  {
    num: '01.',
    title: 'Build your beaded name-tag keychain',
    body: 'Type your name, choose colors for every single 3D-printed letter bead, pick your braided cord and end caps, and add a star bead or keyring charm.',
  },
  {
    num: '02.',
    title: 'Copy your verified NameLab code',
    body: 'Every bead color, knot style, cord fleck, and charm is saved inside a compact NL2 design code protected by a CRC32 checksum. Paste it back anytime to reopen your exact design.',
  },
  {
    num: '03.',
    title: 'Send it to NameLab via TikTok DM',
    body: 'Paste your NL2 code into a direct message. We decode your exact bead-by-bead recipe, 3D-print every letter, hand-braid the cord, and confirm before shipping.',
  },
];

export function HowItWorksView({ onStartCustomising }: HowItWorksViewProps) {
  return (
    <section className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 flex flex-col gap-10">
      <div className="max-w-2xl">
        <h1 className="text-[clamp(1.85rem,3vw,2.5rem)] font-bold tracking-[-0.03em] text-[#141416] text-balance leading-tight">
          How ordering with NameLab works
        </h1>
        <p className="mt-2.5 text-[15px] text-[#52525B] leading-relaxed">
          We hand-assemble personalised 3D-printed beaded name tags on braided cord. Design yours live, copy your code, and send it to us to print.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {STEPS.map((step) => (
          <div
            key={step.num}
            className="bg-white border border-[#E2E2DC] rounded-xl p-6 flex flex-col gap-2.5"
          >
            <span className="text-xs font-mono text-[#71717A] tabular-nums">{step.num}</span>
            <h2 className="text-base font-semibold text-[#141416]">{step.title}</h2>
            <p className="text-[13px] text-[#52525B] leading-relaxed">{step.body}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#E2E2DC] rounded-xl p-6 flex flex-col gap-3">
        <h2 className="text-sm font-semibold text-[#141416]">
          Preview vs. finished handmade keychain
        </h2>
        <p className="text-[13px] text-[#52525B] leading-relaxed">
          The interactive preview shows an accurate digital mockup of bead colors, braided rope flecks, end caps, and charm layout. Because every keychain is 3D-printed and hand-knotted, slight natural variations in filament sheen, knot spacing, and bead rotation make each piece one of a kind.
        </p>
        <div className="pt-2">
          <MagneticButton variant="primary" size="md" onClick={onStartCustomising}>
            <span>Start Customising</span>
            <ArrowRight className="w-4 h-4" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
