# R5 Akıllı kompozisyon — Blood

This is an original procedural, **optional** automatic drawing planner, not an image-generation model or an expert art assessment. The R4 planner remains byte-identical as `ebru_plan` (legacy mode). The same existing eight-float recipes, manual-tools semantics, palette-exact Blood inverse renderer, and import/export format are used.

## Implementation
- Added `core/composition.blood`. Export `ebru_plan_smart(out,style,theme,seed,aspect)` uses the same ABI as `ebru_plan`. It rejects an unsupported aspect or insufficient buffer; no hidden fallback. Exact operation budget: fewer than 512 actions per viable candidate. Five tested ratios in 0.5–2.0 work; the UI can make the old mode explicitly selectable.
- Up to three deterministic candidates are generated from the requested seed and variant index. Themes remain the existing three color palettes (not separate regional or country themes).
- Each candidate is actually sampled via Blood's inverse mapping at an aspect-adaptive 16-row grid (8–32 columns, around 384 samples on a 3:2 tray). Ranking includes chroma-weighted opponent-hue concentration, saturated accent/average chroma, pairwise neighboring contrast density, luminance variation, center-of-weight, bilateral visual weight, quadrant balance and bare-film coverage. The best-ranked valid recipe wins; all ties resolve to earlier candidate.
- The weighted objective is bounded from 0 to 100 but **not** a human 10-point quality score. It is only a deterministic, transparent candidate-selection heuristic. It can favor one pattern's statistics over another even when a viewer prefers the other. It is evaluated before non-neutral material radius adjustments by the UI.
- `ebru_composition_score(ops,style,aspect)` exposes that same metric for reproducibility; it is not a visual judge or proof of traditional correctness.

## New structural variants
- Hatip-inspired: quiet, fine cream/celadon marbling as actual inserted pigment; staggered medallions with six or four lobes, smaller borders, layered contrasting rings and genuine radial biz strokes. The earlier draft crowded/clipped edges; the final corrected spacing is inset. Never uses painted sprites.
- Şal-inspired: three original pigment layers with restrained accent density, two fine periodic tine passes, smooth wave bends and orderly alternating vortices. Less giant disconnected swirl masses; fine, cloth-like rhythm.
- Lale, Karanfil, Sümbül: original refined blossom colors/layers, visually calmer ground, spaced focal flowers scaled for tray orientation and preserved proven R4 stem-and-two-tone-leaf geometry. Early experimental new stem was visually jagged/disconnected and was deliberately rejected; final uses the better prior stem. Carnation's visible scalloped silhouette was restored after testing an over-rounded ring draft. Sümbül remains an approximation with overlapping pigment tiers.
- Six other automatic styles use the same existing recipe generator with three candidate seeds ranked by the actual sampled pattern. Manual drawing and R4 plans stay unchanged.

These are Ottoman-marbling-inspired original algorithmic recipes, not historically certified reproductions, physical chemistry, or copied works. No outside artwork assets, screenshots, masks, or image overlays are included.

## Reproducing the validation

Within `web/blood`, after building a saved R4 baseline WASM and the R5 WASM:

```sh
EBRU_R4_WASM=/path/to/r4-core.wasm EBRU_R5_WASM=/path/to/r5-core.wasm node reference/r5/qa-composition.mjs /tmp/r5-composition
```

This script checks actual R4/R5 legacy plan and raw pixel equivalence on all eleven styles, three palettes and two seeds; six sets of raw smart images per style across five tray ratios, checks opacity, exact palette and coverage, bounded coordinates and operation count; also checks deterministic/nonidentical-seed behavior at 3:2. It generates 480×320 actual WASM before/after antialiased images for two seeds for the five improved styles. No CSS-generated art or visual overlays. The images are evidence artifacts, not committed binary assets.

## Actual final evidence

- Blood compiler check, 29/29 native tests, zero lint findings, release WASM build.
- 66 legacy R4 byte-exact plan + raw render checks (11 × 3 palettes × 2 seeds).
- 330 successful new smart plans and raw render checks (11 × 3 × 2 × five ratios: 1:2, 9:16, 3:2, 16:9, 2:1). All opaque; zero out-of-palette pixels; minimum actual pigment coverage 88.31%. Largest 497 actions (<512).
- Median smart planning 8.20 ms; p95 26.13 ms in the shared cloud CPU/WASM runner (not RTX/browser performance). Includes generation of three actual previews and ranking. Rendering latency is separate.
- 10 actual 480×320 before/after art pairs, five styles and two seeds. Portrait actual 270×480 sheet also visually inspected; all five focal designs fit.
- Hatip mean rank by seed 63.50→80.48 and 65.16→80.19; floral changes improve this low-resolution rank for both seeds. Şal rank decreased 81.40→78.32 and 85.03→78.61 because the ranker does not fully capture the intentionally finer cloth-like visual structure; the actual images visibly show new parallel/tapered swirls. Numeric aesthetic superiority is **not** claimed for every style.
- The matrix was run against the final composition candidate before tightening non-finite input rejection. The sealed guard-only rebuild rejects 13 malformed API calls; 15 representative valid recipes across the three ratios 9:16, 3:2, 16:9 are byte-equal before/after. Full observed numeric results in `qa-composition-evidence.json`.

The sealed composition source SHA256 is 691da2d72036ba90e192ac0d98ec3749f8fa55cc78a11e53c9ac31dbf23bede3. Integration with other R5 subsystems requires rerunning the real user entry point.
