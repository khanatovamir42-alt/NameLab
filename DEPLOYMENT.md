# NameLab — Documentation & Cloudflare Pages Deployment Guide

NameLab is a static web application for customising **personalised 3D-printed beaded name-tag keychains**, generating deterministic CRC32-verified design codes (`NL2`), and exporting millimeter-accurate 2D manufacturing references from a separate owner-only decoder route.

---

## 1. Technology Stack

| Layer | Choice | Why |
| --- | --- | --- |
| UI Framework | React 19 + TypeScript | Maintainable, modular components with strict types |
| Bundler | Vite 8 (multi-page build) | Splits public `/` and owner `/decoder` into separate HTML/JS bundles |
| Styling | Tailwind CSS v4 | Tiny compiled CSS footprint, mobile-first layout |
| Animation | Framer Motion (`MotionValue` + springs) | Smooth 60fps pointer/touch 3D tilt and magnetic button text with reduced-motion support |
| Rendering | Layered inline SVG + Canvas PNG export | Crisp at any zoom, exact 6 px/mm coordinate math, transparent PNG exports |
| Icons | `lucide-react` | Lightweight tree-shaken icons |
| Testing | Node built-in test runner via `tsx --test` | Zero extra test framework dependencies |

No database, paid backend, or permanently running server is required.

---

## 2. Local Development & Commands

```bash
# Install dependencies
npm install

# Start local development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Run automated design-code & export tests
npm test

# Build production static bundle to dist/
npm run build
```

During local development:
- Public customer customiser: `http://localhost:3000/`
- Owner decoder (local testing only): `http://localhost:3000/decoder.html`

---

## 3. Cloudflare Pages Build Settings (Free Plan)

| Setting | Value |
| --- | --- |
| Framework preset | `Vite` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node.js version | `20` or `22` |
| Environment variables | None required |

### Included Routing & Security Headers

- **Native routing (no `_redirects` file needed):** Cloudflare Pages and Cloudflare Workers with Static Assets automatically serve `dist/decoder.html` at `/decoder` and `dist/index.html` at `/`, with `not_found_handling: "single-page-application"` handling unmatched routes (a wildcard `/* /index.html 200` rule in `_redirects` triggers Cloudflare error `100324: Infinite loop detected` and is intentionally omitted).
- `public/_headers` sets `X-Robots-Tag: noindex, nofollow` and `Cache-Control: no-store, no-cache, must-revalidate, private` on `/decoder*`, plus long-lived caching on immutable `/assets/*`.

### Deploy via Git (Recommended)
1. Push the repository to GitHub or GitLab.
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Configure Build command `npm run build` and Output directory `dist`.
4. Click **Save and Deploy**.

### Deploy via Wrangler CLI
```bash
npm install
npm run build
npx wrangler pages deploy dist --project-name=namelab
```

---

## 4. Securing the Private Decoder (Cloudflare Zero Trust Access)

The old client-side `localStorage` password lock has been **removed** because browser-side JavaScript cannot securely hide secrets or block determined inspection.

Instead, NameLab builds `/decoder` (`dist/decoder.html`) as a **separate HTML bundle** with its own JS entry point (`src/decoder-main.tsx`). Ordinary customers loading `/` never download the decoder code and see no decoder link in navigation.

### Step-by-step Cloudflare Zero Trust Access Setup (Free Plan, up to 50 users)

1. Go to **Cloudflare Dashboard** → **Zero Trust** → **Access** → **Applications**.
2. Click **Add an application** → **Self-hosted**.
3. Set **Application name** to `NameLab Owner Decoder`.
4. Set **Session duration** (e.g., `24 hours`).
5. Under **Application domain**:
   - **Subdomain / Domain**: your Cloudflare Pages custom domain (e.g. `namelab.yourdomain.com`) or `<project>.pages.dev` hostname.
   - **Path**: `decoder` (protects `/decoder`, `/decoder/`, and `/decoder.html`).
   - *Best-practice alternative:* Configure an **Access rule** matching both `/decoder*` and `decoder.html` so direct navigation to `/decoder.html` is also gated at the edge. For strict hostname isolation, you can additionally bind a dedicated subdomain like `decoder.yourdomain.com` pointing to the same site and gate the entire subdomain.
6. Create an **Allow policy**:
   - **Policy name**: `NameLab Owners Only`
   - **Action**: `Allow`
   - **Include rule**: **Emails** → enter your authorised owner email address (e.g. `khanatovamir42@gmail.com`).
7. Save the application.
8. Cloudflare Access requires an authentication method (e.g. **One-time PIN** via email — enabled by default on Zero Trust Free — or Google sign-in).

### Manual Verification Checklist (Required After Deploying)
Because Cloudflare credentials are not available in this environment, verify these steps yourself after deploying:

1. Open an **incognito / unauthenticated browser**.
2. Visit `https://<your-domain>/` → confirm the public NameLab customiser loads directly with **no login prompt**.
3. Visit `https://<your-domain>/decoder` → confirm you are **redirected to Cloudflare Access login** before the page renders.
4. Visit `https://<your-domain>/decoder.html` directly → confirm it is **also blocked/redirected** to Cloudflare Access login.
5. Sign in with your authorised owner email → confirm the decoder loads cleanly.
6. Attempt sign-in with an unauthorised email → confirm access is denied.

---

## 5. Design Code Format & Compatibility

Canonical format (schema v2):

```text
NL2.<base64url-utf8-json>.<CRC32-HEX-8>
```

- **Deterministic**: Identical settings always produce the exact same code.
- **Unicode-safe**: Uses UTF-8 `TextEncoder` / `TextDecoder` (supports accents, CJK, Cyrillic, Arabic, emojis, quotes, and punctuation).
- **Tamper-evident**: 8-character uppercase CRC32 checksum catches single-character edits, truncation, and paste errors.
- **Input hardened**: Rejects strings longer than `8192` characters, malformed headers, invalid base64url, invalid UTF-8 JSON, and unsupported schema versions (`v < 1` or `v > 2`).
- **Backward compatibility**: Legacy `NL1.<payload>.<crc32>` and `PLN1.<payload>.<crc32>` codes remain readable in both the paste-code slot, share URL loader, and decoder, migrating automatically to `NL2`.
- **Database-free**: Every supported customisation setting is stored explicitly inside the payload so future default changes never alter older customer tags.

Short human-readable reference IDs follow the format `NL-XXXX-XXXX` (derived from the CRC32 checksum).

---

## 6. Export Formats & Known Manufacturing Limitations

| Export | What it is | Details |
| --- | --- | --- |
| Interactive 3D Stage | **Visual preview** | Shows tilt, lighting sheen, front/back hardware, and surface pattern previews. |
| Manufacturing SVG (`namelab-*-manufacturing.svg`) | **2D manufacturing geometry** | Explicit physical units (`width="76mm" height="42mm"`, `viewBox="0 0 76 42"`, exact `6 px/mm` scale). Semantic layers: `layer-cut-outline`, `layer-hardware-cutouts`, `layer-border`, `layer-emblem`, `layer-text`, `layer-badge-id`. All preview glare, gradients, shadows, and cosmetic textures are stripped. |
| Transparent PNG (`namelab-*.png`) | **High-res flat raster (3×)** | Transparent background outside silhouette, exact aspect ratio, no UI elements, no watermarks. |
| JSON Spec (`namelab-*-spec.json`) | **Versioned machine-readable spec** | Separates `physicalDimensions`, `manufacturingParameters`, `visualPreviewParameters` (`visualOnly: true`), `rawDesign`, and `limitations`. |

### Honest Limitations
1. **No direct STL / 3MF generation yet**: This static web app produces 2D SVG geometry and manufacturing specifications — **not** ready-to-slice 3D solid meshes. Extrusion, bevel depth, text height, and magnet pocket tolerances must be applied in CAD/slicer software (Fusion 360, Blender, Bambu Studio, PrusaSlicer, etc.).
2. **SVG text is live `<text>` (not converted to outlines)**: To avoid bundling large TTF/OTF font files and keep the mobile TikTok bundle fast, exported SVGs embed font names/weights inside `<desc>` metadata. Install the listed font locally or convert text to paths/outlines in Inkscape or Illustrator if your CAD/slicer tool ignores web fonts.
3. **Nominal thickness**: Bead and cord dimensions shown in specs are baseline nominal estimates. Confirm final tolerances against your printer, cord thickness, and hardware.
4. **Logo asset**: The NameLab Bloom logo is bundled at `/assets/aistudio/_______________________________-_______48c90ce2.png` and used in the header, decoder header, footer, and favicon.
