import { useId, type Ref } from 'react';
import {
  getBeadFontSpec,
  getHardwareSpec,
  type AccentBeadShape,
  type CharmType,
  type TagDesign,
} from '../types/tag';
import {
  computeKeychainLayout,
  heartPath,
  shadeHex,
  starPolygonPoints,
} from '../lib/tagGeometry';

interface NameTagSvgProps {
  design: TagDesign;
  side?: 'front' | 'back';
  refCode?: string;
  className?: string;
  svgRef?: Ref<SVGSVGElement>;
}

/**
 * Renders a chunky 3D cylindrical braided cord segment with woven fleck stitches,
 * grounded contact shadow, and rounded top light ridge.
 */
function RopeSegment({
  d,
  cordColor,
  fleckColor,
  width = 13,
}: {
  d: string;
  cordColor: string;
  fleckColor: string;
  width?: number;
}) {
  const deepShadow = shadeHex(cordColor, -58);
  const rimShade = shadeHex(cordColor, -28);
  const topHighlight = shadeHex(cordColor, 26);

  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {/* Grounded contact shadow cast onto table */}
      <path d={d} stroke="#141416" strokeWidth={width + 3.5} opacity={0.14} transform="translate(1.5, 4.5)" />
      {/* Dark cylindrical bottom-side rim */}
      <path d={d} stroke={deepShadow} strokeWidth={width + 1.8} opacity={0.58} />
      {/* Shaded lower body */}
      <path d={d} stroke={rimShade} strokeWidth={width} />
      {/* Main cylindrical core slightly lifted toward upper-left light */}
      <path d={d} stroke={cordColor} strokeWidth={width * 0.84} transform="translate(-0.4, -0.9)" />
      {/* Woven diagonal fleck stitches */}
      <path
        d={d}
        stroke={fleckColor}
        strokeWidth={width * 0.42}
        strokeDasharray="3.4 9.2"
        opacity={0.86}
        transform="translate(-0.2, -0.5)"
      />
      <path
        d={d}
        stroke={shadeHex(fleckColor, -24)}
        strokeWidth={width * 0.24}
        strokeDasharray="2.2 10.4"
        strokeDashoffset="5.5"
        opacity={0.62}
        transform="translate(0.5, 1.2)"
      />
      {/* Bright upper light tube highlight */}
      <path
        d={d}
        stroke={topHighlight}
        strokeWidth={width * 0.34}
        opacity={0.48}
        transform="translate(-0.6, -2.1)"
      />
      <path
        d={d}
        stroke="#FFFFFF"
        strokeWidth={width * 0.16}
        opacity={0.55}
        transform="translate(-0.8, -2.5)"
      />
    </g>
  );
}

/**
 * Sculpted 3D macramé spacer knot between letter beads (or pearl/twist alternatives).
 */
function SpacerKnot({
  cx,
  cy,
  cordColor,
  fleckColor,
  style,
}: {
  cx: number;
  cy: number;
  cordColor: string;
  fleckColor: string;
  style: TagDesign['cordKnotStyle'];
}) {
  const deep = shadeHex(cordColor, -52);
  const dark = shadeHex(cordColor, -28);
  const mid = shadeHex(cordColor, -10);
  const light = shadeHex(cordColor, 22);

  if (style === 'twisted') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <ellipse rx={7.5} ry={7} fill="#141416" opacity={0.16} transform="translate(1.5, 4) rotate(-22)" />
        <ellipse rx={7.4} ry={6.8} fill={dark} stroke={deep} strokeWidth={0.9} transform="rotate(-22)" />
        <ellipse rx={5.8} ry={4.9} fill={cordColor} transform="translate(-0.6, -1) rotate(-22)" />
        <ellipse rx={3.6} ry={2.1} fill={fleckColor} opacity={0.78} transform="translate(-0.5, -1.2) rotate(-22)" />
        <ellipse rx={2.5} ry={1.2} fill="#FFFFFF" opacity={0.58} transform="translate(-1.8, -2.6) rotate(-22)" />
      </g>
    );
  }

  if (style === 'beads') {
    return (
      <g transform={`translate(${cx}, ${cy})`}>
        <circle r={7} fill="#141416" opacity={0.18} transform="translate(1.5, 3.8)" />
        <circle r={7} fill={dark} stroke={deep} strokeWidth={0.9} />
        <circle cx={-0.7} cy={-0.9} r={5.4} fill={cordColor} />
        <circle cx={-1.8} cy={-2.2} r={2.8} fill={light} opacity={0.72} />
        <circle cx={-2.4} cy={-2.8} r={1.3} fill="#FFFFFF" opacity={0.85} />
      </g>
    );
  }

  // Chunky 3D braided macramé square knot between beads
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <rect
        x={-8.5}
        y={-12}
        width={17}
        height={24}
        rx={7.5}
        fill="#141416"
        opacity={0.18}
        transform="translate(1.8, 4.4)"
      />
      {/* Deep crevice shadow behind knot strands */}
      <rect x={-8.2} y={-11.8} width={16.4} height={23.6} rx={7} fill={deep} opacity={0.62} />
      {/* Back diagonal strand */}
      <path
        d="M 6 -10 C 1 -12.5, -6.5 -8.5, -6.5 -2 C -6.5 4.5, 6.5 4, 6.5 10.5"
        fill="none"
        stroke={mid}
        strokeWidth={8}
        strokeLinecap="round"
      />
      {/* Front diagonal strand */}
      <path
        d="M -6.5 -10 C -1 -12.5, 6.5 -8.5, 6.5 -2 C 6.5 4.5, -6.5 4, -6.5 10.5"
        fill="none"
        stroke={cordColor}
        strokeWidth={8.4}
        strokeLinecap="round"
      />
      {/* Shadow fold line separating strands */}
      <path
        d="M -6 -2.5 Q 0 1.5, 6 -2"
        fill="none"
        stroke={deep}
        strokeWidth={1.6}
        strokeLinecap="round"
        opacity={0.34}
      />
      {/* Woven colored flecks */}
      <path
        d="M -5.2 -6.2 L 3.8 -1 M -4.2 3.2 L 4.8 8.2"
        stroke={fleckColor}
        strokeWidth={2.4}
        strokeLinecap="round"
        opacity={0.82}
      />
      {/* Glossy top-edge fiber highlights */}
      <path
        d="M -5.5 -9.2 C -1 -11.6, 3.8 -9.4, 5.2 -5.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={2.1}
        strokeLinecap="round"
        opacity={0.58}
      />
      <path
        d="M -5.2 2.5 C -2.8 1.2, 0.5 1.8, 2.5 3.6"
        fill="none"
        stroke={light}
        strokeWidth={1.6}
        strokeLinecap="round"
        opacity={0.52}
      />
    </g>
  );
}

/**
 * 3D conical bell cord-end stopper cap (aglet) with vertical plastic shading and recessed bore.
 */
function CordEndTip({
  x,
  y,
  angleDeg,
  color,
  gradId,
}: {
  x: number;
  y: number;
  angleDeg: number;
  color: string;
  gradId: string;
}) {
  const dark = shadeHex(color, -52);
  const deep = shadeHex(color, -68);

  return (
    <g transform={`translate(${x}, ${y}) rotate(${angleDeg})`}>
      {/* Soft grounded drop shadow */}
      <path
        d="M -10 -7.5 L 12.5 -11.5 C 16.5 -11.5, 18.5 -6, 18.5 0 C 18.5 6, 16.5 11.5, 12.5 11.5 L -10 7.5 Z"
        fill="#141416"
        opacity={0.18}
        transform="translate(1.5, 4.8)"
      />
      {/* Extruded rim thickness */}
      <path
        d="M -10 -7 L 12.5 -11 C 16.5 -11, 18.5 -5.8, 18.5 0 C 18.5 5.8, 16.5 11, 12.5 11 L -10 7 Z"
        fill={`url(#${gradId})`}
        stroke={dark}
        strokeWidth={1.05}
      />
      {/* Flared front collar ring */}
      <ellipse
        cx={13}
        cy={0}
        rx={4.1}
        ry={10.2}
        fill={shadeHex(color, -18)}
        stroke={dark}
        strokeWidth={0.85}
      />
      {/* Recessed dark bore cavity */}
      <ellipse cx={14.1} cy={0} rx={2.2} ry={6.8} fill={deep} opacity={0.62} />
      {/* Glossy cylindrical highlight stripe */}
      <path
        d="M -8 -3.8 L 10.2 -7.2"
        stroke="#FFFFFF"
        strokeWidth={2.6}
        strokeLinecap="round"
        opacity={0.68}
      />
      <path
        d="M -7 -1.2 L 9.4 -3.6"
        stroke={shadeHex(color, 34)}
        strokeWidth={1.6}
        strokeLinecap="round"
        opacity={0.45}
      />
    </g>
  );
}

/**
 * Plump multi-layer 3D extruded accent charm bead strung before the metallic spacer bead.
 */
function AccentBead({
  shape,
  cx,
  cy,
  color,
  glossy,
  gradId,
}: {
  shape: AccentBeadShape;
  cx: number;
  cy: number;
  color: string;
  glossy: boolean;
  gradId: string;
}) {
  if (shape === 'none') return null;
  const sideDeep = shadeHex(color, -56);
  const sideDark = shadeHex(color, -36);
  const sideMid = shadeHex(color, -18);
  const rimLight = shadeHex(color, 34);
  const layers = [6.4, 5.1, 3.8, 2.5, 1.2];

  if (shape === 'star') {
    const pts = starPolygonPoints(0, 0, 20.5, 10.2, 5);
    return (
      <g transform={`translate(${cx}, ${cy}) rotate(14)`}>
        {/* Ground shadow */}
        <polygon points={pts} fill="#141416" opacity={0.18} transform="translate(3.6, 8.6)" />
        {/* Smooth chunky 3D walls */}
        {layers.map((dy, i) => (
          <polygon
            key={dy}
            points={pts}
            fill={i < 2 ? sideDeep : i < 4 ? sideDark : sideMid}
            stroke={sideDeep}
            strokeWidth={0.9}
            strokeLinejoin="round"
            transform={`translate(${dy * 0.42}, ${dy})`}
          />
        ))}
        {/* Puffed 3D face */}
        <polygon
          points={pts}
          fill={`url(#${gradId})`}
          stroke={sideDark}
          strokeWidth={1}
          strokeLinejoin="round"
        />
        {/* Inner playful puffy bevel highlight */}
        <polygon
          points={starPolygonPoints(0, 0, 14.5, 7.2, 5)}
          fill="none"
          stroke={rimLight}
          strokeWidth={1.6}
          strokeLinejoin="round"
          opacity={0.48}
        />
        {glossy && (
          <>
            <ellipse cx={-4.8} cy={-5.6} rx={3.6} ry={2.2} fill="#FFFFFF" opacity={0.78} transform="rotate(-28 -4.8 -5.6)" />
            <circle cx={-1.2} cy={-9.5} r={1.4} fill="#FFFFFF" opacity={0.7} />
          </>
        )}
      </g>
    );
  }

  if (shape === 'heart') {
    const hp = heartPath(0, 0, 34);
    return (
      <g transform={`translate(${cx}, ${cy}) rotate(-10)`}>
        <path d={hp} fill="#141416" opacity={0.18} transform="translate(3.2, 8.2)" />
        {layers.map((dy, i) => (
          <path
            key={dy}
            d={hp}
            fill={i < 2 ? sideDeep : i < 4 ? sideDark : sideMid}
            stroke={sideDeep}
            strokeWidth={0.8}
            transform={`translate(${dy * 0.4}, ${dy})`}
          />
        ))}
        <path d={hp} fill={`url(#${gradId})`} stroke={sideDark} strokeWidth={1} />
        {glossy && (
          <>
            <ellipse cx={-6.2} cy={-5} rx={4.2} ry={2.4} fill="#FFFFFF" opacity={0.72} transform="rotate(-28 -6.2 -5)" />
            <circle cx={4.8} cy={-5.6} r={1.6} fill="#FFFFFF" opacity={0.48} />
          </>
        )}
      </g>
    );
  }

  if (shape === 'flower') {
    const petalPositions = [0, 72, 144, 216, 288].map((deg) => ({
      deg,
      px: Math.cos((deg * Math.PI) / 180) * 10,
      py: Math.sin((deg * Math.PI) / 180) * 10,
    }));
    return (
      <g transform={`translate(${cx}, ${cy}) rotate(12)`}>
        {/* Ground shadow */}
        {petalPositions.map((p) => (
          <circle key={`sh-${p.deg}`} cx={p.px + 2.8} cy={p.py + 7.2} r={8.2} fill="#141416" opacity={0.15} />
        ))}
        {/* Thick 3D side base */}
        {[5.2, 3.4, 1.6].map((dy, i) => (
          <g key={dy} transform={`translate(${dy * 0.4}, ${dy})`}>
            {petalPositions.map((p) => (
              <circle key={`${dy}-${p.deg}`} cx={p.px} cy={p.py} r={7.9} fill={i === 0 ? sideDeep : sideDark} />
            ))}
          </g>
        ))}
        {/* Top plump petals */}
        {petalPositions.map((p) => (
          <g key={`top-${p.deg}`}>
            <circle cx={p.px} cy={p.py} r={7.9} fill={`url(#${gradId})`} stroke={sideDark} strokeWidth={0.9} />
            {glossy && (
              <ellipse
                cx={p.px - 2.2}
                cy={p.py - 2.4}
                rx={2.5}
                ry={1.4}
                fill="#FFFFFF"
                opacity={0.55}
                transform={`rotate(-25 ${p.px - 2.2} ${p.py - 2.4})`}
              />
            )}
          </g>
        ))}
        {/* Center dome */}
        <circle r={6.8} fill="#D49B12" transform="translate(0.5, 1.8)" />
        <circle r={6.6} fill="#FFE36E" stroke="#C79210" strokeWidth={0.9} />
        <ellipse cx={-2} cy={-2.2} rx={2.8} ry={1.7} fill="#FFFFFF" opacity={0.78} transform="rotate(-25 -2 -2.2)" />
      </g>
    );
  }

  // Chunky 3D glossy disc bead
  return (
    <g transform={`translate(${cx}, ${cy})`}>
      <circle r={14} fill="#141416" opacity={0.18} transform="translate(3, 7.6)" />
      {layers.map((dy, i) => (
        <circle
          key={dy}
          r={13.8}
          fill={i < 2 ? sideDeep : i < 4 ? sideDark : sideMid}
          transform={`translate(${dy * 0.4}, ${dy})`}
        />
      ))}
      <circle r={13.8} fill={`url(#${gradId})`} stroke={sideDark} strokeWidth={0.95} />
      {glossy && (
        <>
          <ellipse cx={-4.6} cy={-5.2} rx={4.6} ry={2.4} fill="#FFFFFF" opacity={0.72} transform="rotate(-30 -4.6 -5.2)" />
          <circle cx={4.2} cy={5.8} r={2.2} fill={rimLight} opacity={0.28} />
        </>
      )}
    </g>
  );
}

/**
 * Glossy 3D dangling keyring charms matching the video (red jingle bell, cute buddy figurine, etc.).
 */
function KeyringCharm({
  type,
  color,
  x,
  y,
  angle,
  hwMid,
  hwDark,
  gradId,
}: {
  type: CharmType;
  color: string;
  x: number;
  y: number;
  angle: number;
  hwMid: string;
  hwDark: string;
  gradId: string;
}) {
  if (type === 'none') return null;
  const dark = shadeHex(color, -52);

  return (
    <g transform={`translate(${x}, ${y}) rotate(${angle})`}>
      {/* Tiny metallic jump ring & chain link */}
      <line x1={0} y1={-18} x2={0} y2={-4} stroke={hwDark} strokeWidth={2.4} strokeDasharray="3 2" />
      <circle cx={0} cy={-16} r={4.2} fill="none" stroke={hwMid} strokeWidth={1.8} />

      {type === 'bell' && (
        <g transform="translate(0, 16)">
          {/* Soft table cast shadow */}
          <ellipse cx={2.8} cy={8} rx={19.5} ry={17.5} fill="#141416" opacity={0.22} />
          {/* Glossy metallic sphere with radial studio lighting */}
          <circle r={19.6} fill={`url(#${gradId})`} stroke={dark} strokeWidth={1.1} />
          {/* Embossed equator bead seam */}
          <path d="M -18.8 1.5 Q 0 8.5, 18.8 1.5" fill="none" stroke={shadeHex(color, -46)} strokeWidth={2.6} />
          <path d="M -18.4 0 Q 0 6.8, 18.4 0" fill="none" stroke={shadeHex(color, 26)} strokeWidth={0.9} opacity={0.45} />
          {/* Classic jingle bell sound slot */}
          <rect x={-10} y={8.5} width={20} height={3.4} rx={1.7} fill="#1D0604" />
          <circle cx={-10} cy={10.2} r={3.2} fill="#1D0604" />
          <circle cx={10} cy={10.2} r={3.2} fill="#1D0604" />
          {/* Double studio window specular reflections */}
          <path
            d="M -11.5 -7.5 C -7.5 -14.2, 0.8 -15.4, 7.2 -11"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={3.8}
            strokeLinecap="round"
            opacity={0.82}
          />
          <circle cx={-12.6} cy={-1.8} r={2.3} fill="#FFFFFF" opacity={0.68} />
          {/* Subtle warm bounce light along lower right */}
          <path
            d="M 8 14 Q 14 11, 15.8 5"
            fill="none"
            stroke={shadeHex(color, 44)}
            strokeWidth={1.6}
            strokeLinecap="round"
            opacity={0.35}
          />
        </g>
      )}

      {type === 'figurine' && (
        <g transform="translate(0, 16)">
          {/* Soft grounded shadow */}
          <ellipse cx={2.2} cy={14} rx={13} ry={16.5} fill="#141416" opacity={0.18} />
          {/* Rounded 3D body with lower shadow */}
          <rect x={-10.5} y={4} width={21} height={18.5} rx={9.5} fill="#E7E5DE" stroke="#BFBEB6" strokeWidth={1} />
          <ellipse cx={-2} cy={11} rx={6.5} ry={5.5} fill="#FFFFFF" opacity={0.78} />
          {/* Pastel sculpted collar/scarf band */}
          <rect x={-11.5} y={2} width={23} height={7} rx={3.5} fill={`url(#${gradId})`} stroke={shadeHex(color, -42)} strokeWidth={0.9} />
          <path d="M 6.2 6.2 L 10.6 14.5 L 4.8 14.5 Z" fill={shadeHex(color, -18)} stroke={shadeHex(color, -42)} strokeWidth={0.7} />
          <path d="M -8 3.6 H 6" stroke="#FFFFFF" strokeWidth={1.3} strokeLinecap="round" opacity={0.48} />
          {/* Sculpted floppy ears */}
          <ellipse cx={-11.4} cy={-4} rx={4.8} ry={8.4} fill="#E9E8E2" stroke="#C4C2BA" strokeWidth={1} transform="rotate(16 -11.4 -4)" />
          <ellipse cx={11.4} cy={-4} rx={4.8} ry={8.4} fill="#DFDDD6" stroke="#BCBAB2" strokeWidth={1} transform="rotate(-16 11.4 -4)" />
          {/* Plump rounded puppy/bunny head */}
          <ellipse cx={0} cy={-7} rx={12} ry={10.5} fill="#ECEBE6" stroke="#C6C4BC" strokeWidth={1} />
          <ellipse cx={-1.8} cy={-9.2} rx={8.6} ry={6.8} fill="#FFFFFF" opacity={0.86} />
          {/* Glossy eyes with sparkle catchlights */}
          <circle cx={-4.1} cy={-7} r={1.65} fill="#1F2024" />
          <circle cx={-4.6} cy={-7.5} r={0.55} fill="#FFFFFF" />
          <circle cx={4.1} cy={-7} r={1.65} fill="#1F2024" />
          <circle cx={3.6} cy={-7.5} r={0.55} fill="#FFFFFF" />
          {/* Cute sculpted nose + highlight */}
          <ellipse cx={0} cy={-4.1} rx={1.85} ry={1.25} fill="#313136" />
          <ellipse cx={-0.6} cy={-4.5} rx={0.65} ry={0.38} fill="#FFFFFF" opacity={0.65} />
          {/* Rosy cheeks */}
          <circle cx={-6.8} cy={-4.2} r={2.1} fill="#FFA0A0" opacity={0.52} />
          <circle cx={6.8} cy={-4.2} r={2.1} fill="#FFA0A0" opacity={0.52} />
        </g>
      )}

      {type === 'heart' && (
        <g transform="translate(0, 14)">
          <path d={heartPath(0, 0, 35)} fill="#141416" opacity={0.18} transform="translate(2.5, 6.8)" />
          {[4.2, 2.8, 1.4].map((dy, i) => (
            <path
              key={dy}
              d={heartPath(0, 0, 35)}
              fill={i === 0 ? shadeHex(color, -56) : shadeHex(color, -32)}
              transform={`translate(${dy * 0.4}, ${dy})`}
            />
          ))}
          <path d={heartPath(0, 0, 35)} fill={`url(#${gradId})`} stroke={dark} strokeWidth={1} />
          <ellipse cx={-6} cy={-4.8} rx={4} ry={2.2} fill="#FFFFFF" opacity={0.78} transform="rotate(-28 -6 -4.8)" />
        </g>
      )}

      {type === 'star' && (
        <g transform="translate(0, 14)">
          <polygon points={starPolygonPoints(0, 0, 18, 8.6, 5)} fill="#141416" opacity={0.18} transform="translate(2.5, 6.8)" />
          {[4.2, 2.8, 1.4].map((dy, i) => (
            <polygon
              key={dy}
              points={starPolygonPoints(0, 0, 18, 8.6, 5)}
              fill={i === 0 ? shadeHex(color, -56) : shadeHex(color, -32)}
              transform={`translate(${dy * 0.4}, ${dy})`}
            />
          ))}
          <polygon points={starPolygonPoints(0, 0, 18, 8.6, 5)} fill={`url(#${gradId})`} stroke={dark} strokeWidth={1} strokeLinejoin="round" />
          <circle cx={-3.8} cy={-4.8} r={3} fill="#FFFFFF" opacity={0.75} />
        </g>
      )}

      {type === 'flower' && (
        <g transform="translate(0, 15)">
          {[0, 72, 144, 216, 288].map((deg) => {
            const px = Math.cos((deg * Math.PI) / 180) * 9.5;
            const py = Math.sin((deg * Math.PI) / 180) * 9.5;
            return (
              <g key={deg}>
                <circle cx={px + 1.8} cy={py + 4.8} r={7.3} fill="#141416" opacity={0.14} />
                <circle cx={px + 0.6} cy={py + 1.8} r={7.2} fill="#D4D2CA" />
                <circle cx={px} cy={py} r={7.2} fill="#FFFFFF" stroke="#CFCEC7" strokeWidth={0.9} />
              </g>
            );
          })}
          <circle r={6.6} fill={`url(#${gradId})`} stroke={shadeHex(color, -40)} strokeWidth={1} />
          <ellipse cx={-2} cy={-2} rx={2.5} ry={1.5} fill="#FFFFFF" opacity={0.7} transform="rotate(-24 -2 -2)" />
        </g>
      )}
    </g>
  );
}

/**
 * Full layered inline SVG renderer of the NameLab beaded braided-cord 3D-printed name tag keychain.
 * Features plump multi-layer extruded letter beads, radial/linear studio shading, glossy highlights,
 * sculpted braided cord knots, conical cord-end caps, and metallic hardware reflections.
 */
export function NameTagSvg({ design, side = 'front', refCode, className = '', svgRef }: NameTagSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const layout = computeKeychainLayout(design);
  const fontSpec = getBeadFontSpec(design.beadFont);
  const hw = getHardwareSpec(design.hardwareFinish);

  const ringGradId = `ring-grad-${uid}`;
  const ringHiGradId = `ring-hi-${uid}`;
  const spacerGradId = `spacer-grad-${uid}`;
  const tipGradId = `tip-grad-${uid}`;
  const accentGradId = `accent-grad-${uid}`;
  const charmPrimaryGradId = `charm-p-${uid}`;
  const charmSecondaryGradId = `charm-s-${uid}`;

  const glossy = design.beadFinish === 'glossy';
  const silk = design.beadFinish === 'silk';
  const isBack = side === 'back';

  const { viewWidth, viewHeight, centerY, ringCx, ringCy, ringOuterR, knotStartX } = layout;

  const tailTopEnd = {
    x: layout.tailStartX + layout.tailLength,
    y: centerY - layout.tailSpread * 0.56,
  };
  const tailBotEnd = {
    x: layout.tailStartX + layout.tailLength * 0.94,
    y: centerY + layout.tailSpread * 0.62,
  };

  const upperLoopPath = `M ${ringCx + 17} ${centerY - 13} C ${ringCx + 42} ${centerY - 21}, ${knotStartX - 12} ${centerY - 10}, ${knotStartX} ${centerY}`;
  const lowerLoopPath = `M ${ringCx + 17} ${centerY + 13} C ${ringCx + 42} ${centerY + 21}, ${knotStartX - 12} ${centerY + 10}, ${knotStartX} ${centerY}`;
  const spinePath = `M ${knotStartX} ${centerY} H ${layout.spacerCx}`;
  const topTailPath = `M ${layout.tailStartX} ${centerY - 4} Q ${layout.tailStartX + layout.tailLength * 0.45} ${centerY - 16}, ${tailTopEnd.x} ${tailTopEnd.y}`;
  const botTailPath = `M ${layout.tailStartX} ${centerY + 4} Q ${layout.tailStartX + layout.tailLength * 0.45} ${centerY + 20}, ${tailBotEnd.x} ${tailBotEnd.y}`;

  // Chunky 3D-printed extrusion depths (tighter steps yield a smooth solid plastic sidewall!)
  const wallDepths = [8.4, 7.2, 6.0, 4.8, 3.6, 2.4, 1.3, 0.5];

  return (
    <svg
      ref={svgRef}
      viewBox={`-10 -8 ${viewWidth + 24} ${viewHeight + 22}`}
      width="100%"
      height="100%"
      role="img"
      aria-label={`${design.name || 'Custom'} NameLab beaded keychain (${side} view)`}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Chrome / Gold / Rose-Gold metallic reflections for split ring */}
        <linearGradient id={ringGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="22%" stopColor={hw.light} />
          <stop offset="48%" stopColor={hw.mid} />
          <stop offset="72%" stopColor={hw.dark} />
          <stop offset="88%" stopColor={hw.light} />
          <stop offset="100%" stopColor={hw.dark} />
        </linearGradient>

        <linearGradient id={ringHiGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.15" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.65" />
        </linearGradient>

        {/* Metallic spherical spacer bead reflection */}
        <radialGradient id={spacerGradId} cx="32%" cy="28%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="22%" stopColor={hw.light} />
          <stop offset="56%" stopColor={hw.mid} />
          <stop offset="86%" stopColor={hw.dark} />
          <stop offset="100%" stopColor={shadeHex(hw.dark, -26)} />
        </radialGradient>

        {/* Conical cord-end aglet vertical gradient */}
        <linearGradient id={tipGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={shadeHex(design.tipColor, 36)} />
          <stop offset="32%" stopColor={design.tipColor} />
          <stop offset="76%" stopColor={shadeHex(design.tipColor, -22)} />
          <stop offset="100%" stopColor={shadeHex(design.tipColor, -48)} />
        </linearGradient>

        {/* Accent bead face lighting */}
        <radialGradient id={accentGradId} cx="32%" cy="28%" r="74%">
          <stop offset="0%" stopColor={shadeHex(design.accentBeadColor, 42)} />
          <stop offset="45%" stopColor={design.accentBeadColor} />
          <stop offset="100%" stopColor={shadeHex(design.accentBeadColor, -24)} />
        </radialGradient>

        {/* Dangling charm lighting */}
        <radialGradient id={charmPrimaryGradId} cx="32%" cy="26%" r="74%">
          <stop offset="0%" stopColor={shadeHex(design.charmPrimaryColor, 54)} />
          <stop offset="38%" stopColor={design.charmPrimaryColor} />
          <stop offset="84%" stopColor={shadeHex(design.charmPrimaryColor, -34)} />
          <stop offset="100%" stopColor={shadeHex(design.charmPrimaryColor, -54)} />
        </radialGradient>
        <radialGradient id={charmSecondaryGradId} cx="32%" cy="26%" r="74%">
          <stop offset="0%" stopColor={shadeHex(design.charmSecondaryColor, 46)} />
          <stop offset="42%" stopColor={design.charmSecondaryColor} />
          <stop offset="100%" stopColor={shadeHex(design.charmSecondaryColor, -30)} />
        </radialGradient>

        {/* Individual 3D pillowy face gradient for every letter bead */}
        {layout.beads.map((b) => (
          <linearGradient
            key={`grad-${b.index}`}
            id={`bead-face-${uid}-${b.index}`}
            x1="15%"
            y1="5%"
            x2="85%"
            y2="95%"
          >
            <stop offset="0%" stopColor={shadeHex(b.color, isBack ? 4 : 38)} />
            <stop offset="45%" stopColor={isBack ? shadeHex(b.color, -16) : b.color} />
            <stop offset="100%" stopColor={shadeHex(b.color, isBack ? -38 : -20)} />
          </linearGradient>
        ))}
      </defs>

      {/* Layer 1: Split keyring with soft cast shadow & chrome reflection */}
      <g>
        <circle
          cx={ringCx}
          cy={ringCy}
          r={ringOuterR}
          fill="none"
          stroke="#141416"
          strokeWidth={9}
          opacity={0.18}
          transform="translate(2.5, 6.2)"
        />
        <circle
          cx={ringCx}
          cy={ringCy}
          r={ringOuterR}
          fill="none"
          stroke={hw.dark}
          strokeWidth={9.2}
          opacity={0.62}
        />
        <circle
          cx={ringCx}
          cy={ringCy}
          r={ringOuterR}
          fill="none"
          stroke={`url(#${ringGradId})`}
          strokeWidth={7.8}
        />
        {/* Crisp double metallic rim shine */}
        <circle
          cx={ringCx}
          cy={ringCy}
          r={ringOuterR - 1.4}
          fill="none"
          stroke={`url(#${ringHiGradId})`}
          strokeWidth={1.6}
        />
      </g>

      {/* Layer 2: Dangling Keyring Charms */}
      {design.charmPrimary !== 'none' && (
        <KeyringCharm
          type={design.charmPrimary}
          color={design.charmPrimaryColor}
          x={ringCx + 10}
          y={ringCy + 42}
          angle={18}
          hwMid={hw.mid}
          hwDark={hw.dark}
          gradId={charmPrimaryGradId}
        />
      )}
      {design.charmSecondary !== 'none' && (
        <KeyringCharm
          type={design.charmSecondary}
          color={design.charmSecondaryColor}
          x={ringCx + 50}
          y={ringCy + 44}
          angle={-10}
          hwMid={hw.mid}
          hwDark={hw.dark}
          gradId={charmSecondaryGradId}
        />
      )}

      {/* Layer 3: 3D Braided Rope Loop, Spine, and Dual Tails */}
      <RopeSegment d={upperLoopPath} cordColor={design.cordColor} fleckColor={design.cordFleckColor} width={13.5} />
      <RopeSegment d={lowerLoopPath} cordColor={design.cordColor} fleckColor={design.cordFleckColor} width={13.5} />
      <RopeSegment d={spinePath} cordColor={design.cordColor} fleckColor={design.cordFleckColor} width={12} />
      <RopeSegment d={topTailPath} cordColor={design.cordColor} fleckColor={design.cordFleckColor} width={11.8} />
      <RopeSegment d={botTailPath} cordColor={design.cordColor} fleckColor={design.cordFleckColor} width={11.8} />

      {/* Interlocking front chrome arc of keyring wrapping over cord loop */}
      <path
        d={`M ${ringCx + 6} ${ringCy - ringOuterR + 0.8} A ${ringOuterR} ${ringOuterR} 0 0 0 ${ringCx - ringOuterR + 1.5} ${ringCy + 9}`}
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={3.2}
        strokeLinecap="round"
        opacity={0.78}
      />

      {/* Layer 4: Sculpted 3D Knots between every adjacent bead */}
      {layout.knotXs.map((kx, idx) => (
        <SpacerKnot
          key={idx}
          cx={kx}
          cy={centerY}
          cordColor={design.cordColor}
          fleckColor={design.cordFleckColor}
          style={design.cordKnotStyle}
        />
      ))}

      {/* Layer 5: Chunky Plump 3D-Printed Individual Letter Beads */}
      {layout.beads.map((b) => {
        const wallDeep = shadeHex(b.color, -62);
        const wallDark = shadeHex(b.color, -42);
        const wallMid = shadeHex(b.color, -22);
        const faceHighlight = shadeHex(b.color, 44);
        const flipScale = isBack ? 'scale(-1, 1)' : '';
        const faceGradUrl = `url(#bead-face-${uid}-${b.index})`;

        return (
          <g
            key={`${b.index}-${b.char}`}
            transform={`translate(${b.cx.toFixed(1)}, ${b.cy.toFixed(1)}) rotate(${b.angle}) ${flipScale}`}
          >
            {/* Directional tabletop cast shadow beneath the chunky extruded bead */}
            <text
              x={4.6}
              y={31.2}
              textAnchor="middle"
              fontFamily={fontSpec.family}
              fontSize={64}
              fontWeight={fontSpec.weight}
              fill="#141416"
              opacity={0.2}
              stroke="#141416"
              strokeWidth={5.5}
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              {b.char}
            </text>

            {/* Smooth 8-layer 3D Extruded Plastic Wall */}
            {wallDepths.map((dy, layerIdx) => {
              const stepColor =
                layerIdx < 2 ? wallDeep : layerIdx < 5 ? wallDark : wallMid;
              return (
                <text
                  key={layerIdx}
                  x={dy * 0.44}
                  y={21 + dy}
                  textAnchor="middle"
                  fontFamily={fontSpec.family}
                  fontSize={64}
                  fontWeight={fontSpec.weight}
                  fill={stepColor}
                  stroke={layerIdx < 3 ? wallDeep : wallDark}
                  strokeWidth={3.8}
                  strokeLinejoin="round"
                  paintOrder="stroke fill"
                >
                  {b.char}
                </text>
              );
            })}

            {/* Plump Lit Front Face */}
            <text
              x={0}
              y={21}
              textAnchor="middle"
              fontFamily={fontSpec.family}
              fontSize={64}
              fontWeight={fontSpec.weight}
              fill={faceGradUrl}
              stroke={isBack ? wallDeep : shadeHex(b.color, -30)}
              strokeWidth={2.2}
              strokeLinejoin="round"
              paintOrder="stroke fill"
            >
              {b.char}
            </text>

            {/* Rounded Puffy Inner Bevel Rim */}
            {!isBack && (
              <text
                x={-0.7}
                y={19.7}
                textAnchor="middle"
                fontFamily={fontSpec.family}
                fontSize={64}
                fontWeight={fontSpec.weight}
                fill="none"
                stroke={faceHighlight}
                strokeWidth={glossy ? 2.1 : silk ? 1.3 : 0.9}
                opacity={glossy ? 0.68 : silk ? 0.42 : 0.25}
                strokeLinejoin="round"
              >
                {b.char}
              </text>
            )}

            {/* Crisp upper-left toy specular glint for glossy finish */}
            {glossy && !isBack && (
              <text
                x={-1.1}
                y={18.8}
                textAnchor="middle"
                fontFamily={fontSpec.family}
                fontSize={64}
                fontWeight={fontSpec.weight}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth={0.95}
                opacity={0.44}
                strokeLinejoin="round"
              >
                {b.char}
              </text>
            )}

            {/* Reverse side cord channel groove */}
            {isBack && (
              <rect
                x={-18}
                y={-4.8}
                width={36}
                height={9.6}
                rx={4.5}
                fill={design.cordColor}
                opacity={0.82}
                stroke={shadeHex(design.cordColor, -40)}
                strokeWidth={0.9}
              />
            )}
          </g>
        );
      })}

      {/* Layer 6: Plump 3D Accent End Bead (star / heart / flower / disc) */}
      {layout.accentCx !== null && (
        <AccentBead
          shape={design.accentBeadShape}
          cx={layout.accentCx}
          cy={centerY}
          color={design.accentBeadColor}
          glossy={glossy || silk}
          gradId={accentGradId}
        />
      )}

      {/* Layer 7: Metallic Round Spacer Bead holding cord tails */}
      <g transform={`translate(${layout.spacerCx}, ${centerY})`}>
        <circle r={12.8} fill="#141416" opacity={0.22} transform="translate(2.5, 6.2)" />
        <circle r={12.8} fill={`url(#${spacerGradId})`} stroke={hw.dark} strokeWidth={0.95} />
        <ellipse
          cx={-4.2}
          cy={-4.6}
          rx={4.1}
          ry={2.6}
          fill="#FFFFFF"
          opacity={0.9}
          transform="rotate(-32 -4.2 -4.6)"
        />
        <circle cx={4.2} cy={4.6} r={2.4} fill={hw.light} opacity={0.38} />
      </g>

      {/* Layer 8: 3D Conical Bell Cord-End Tips (Aglets) */}
      <CordEndTip
        x={tailTopEnd.x + 2}
        y={tailTopEnd.y}
        angleDeg={-18}
        color={design.tipColor}
        gradId={tipGradId}
      />
      <CordEndTip
        x={tailBotEnd.x + 2}
        y={tailBotEnd.y}
        angleDeg={22}
        color={design.tipColor}
        gradId={tipGradId}
      />

      {/* Subtle Reverse Stamp */}
      {side === 'back' && refCode && (
        <text
          x={viewWidth / 2}
          y={viewHeight - 8}
          textAnchor="middle"
          fontFamily='"JetBrains Mono", monospace'
          fontSize={10.5}
          letterSpacing="0.14em"
          fill="#52525B"
          opacity={0.78}
        >
          {`NAMELAB · REVERSE VIEW · ${refCode}`}
        </text>
      )}
    </svg>
  );
}
