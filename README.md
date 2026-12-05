# bpcuffsize

Large-print clinical **Blood Pressure Cuff Size Calculator & Home Monitor Fit Guide** grounded in American Heart Association (AHA) upper-arm measurement guidelines.

## Clinical Sizing Rules Implemented (`src/lib/calculator.mjs`)

1. **Exact AHA Adult Cuff Classification (in & cm):**
   - `Small Adult`: 17–22 cm (`7"–9"`)
   - `Standard Adult`: 22–32 cm (`8.7"–12.6"`)
   - `Wide-Range / Large Adult`: 32–42 cm (`12.6"–16.5"`, covered by `9"–17"` wide cuffs)
   - `Extra-Large (XL)`: 42–52 cm (`16.5"–20.5"`)
2. **AHA 80% / 40% Bladder Geometry:**
   Computes the minimum internal inflatable bladder length (`80%` of mid-upper arm circumference) and width (`40%` of arm circumference) and visualizes heart-level arm alignment via an interactive SVG schematic.
3. **Sizing Error Prevention:**
   Highlights how an undersized cuff inflates systolic BP by `+10 to +20 mmHg` (up to `+25 mmHg` on XL arms), while an oversized cuff on petite arms underestimates systolic BP by `−5 to −10 mmHg`.
4. **Dynamic Monitor Evaluation & Side-by-Side Comparison:**
   Scores 7 validated upper-arm monitors and specialty replacement cuffs (`BEST FIT`, `CHECK NOTE`, `MISMATCH`) against arm circumference, 1- vs. 2-user memory, Bluetooth caregiver sync, AFib/irregular heartbeat screening, and arthritis one-handed pre-formed cuff needs.

## Local Development

```bash
npm test
npm run build
npm run dev
```

To build with an Amazon Associate tag locally:

```bash
AMAZON_AFFILIATE_TAG=yourtag-20 npm run build
```

## GitHub Pages Deployment

No affiliate tag is hardcoded in source files. `.github/workflows/deploy.yml` injects `vars.AMAZON_AFFILIATE_TAG` at build time:

1. Enable **Settings → Pages → Source: GitHub Actions**.
2. Set Repository Variable `AMAZON_AFFILIATE_TAG` under **Settings → Secrets and variables → Actions → Variables**.
3. Push to `main`.

## Disclosure & License

- **Affiliate Disclosure:** As an Amazon Associate I earn from qualifying purchases.
- **License:** [MIT](./LICENSE)
