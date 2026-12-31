# R6 Sanatkâr composition — new layout families

This independent opt-in Blood planner builds genuine marbling action recipes. R5 smart (`ebru_plan_smart`) and R4 classic (`ebru_plan`) remain intact. The new ABI `ebru_plan_art(out,style,theme,seed,aspect)` matches their signatures and returns 0 on unsupported values or missing viable candidate. No image masks, sprites, brush shape overlays or copied artworks.

## Genuine seed-based compositional variation

R5's candidate score tended to prefer very similar symmetric layouts for a motif regardless of seed. In R6, choose an arrangement family *before* scoring candidate pigment rasters:

```
family = (seed + floor(seed/3) + style) % 3
```

This balanced cycle intentionally produces all three layout families three times per nine consecutive seeds and every adjacent seed changes family. It does not pretend to be a random distribution. The five refined styles choose among three candidate recipes within the chosen family using R5's actual low-resolution Blood sampling heuristic. Choosing the family separately prevents the heuristic from collapsing variation. The other six styles delegate exactly to R5 smart. The familiar seeds 1428 and 8031 now choose different families for **all five** refined styles.

### Specific patterns
- **Hatip-inspired:** diamond groups, central eight-lobed rosette with separated ring of smaller satellites, and staggered diagonal pairs. Vary motif count/size, four/six/eight radial-petal pulls and accent colors. Insets corrected to prevent crowding on wide/portrait layouts. Every ring is a real inserted concentric pigment disk followed by actual localized needle pulls.
- **Şal-inspired:** broad bed of navy/teal and cream/gold with small restrained red accents, fewer locally scattered shapes than R5; three arrangements of long comb and wave directions, limited to zero or two broad, gentle localized vortices. Clearer cloth-like flowing rhythm, not random high-frequency distortion.
- **Lale, karanfil, sümbül:** solo hero bloom, diagonal pair with different heights and scales, and three unequal blooms in an arch/cascade. Portrait trays use staggered vertically arranged smaller motifs in the multi-flower variants. Narrow and broader tulip silhouettes, five/seven-scallop carnation variants and distinct rose/gold/slate blossom tones are formed through real pigment deposit and stylus operations; stems retain the connected R5 geometry. The baseline fernlike leaves remain. These are original simplified flower-inspired motifs, not physically reconstructed flowers.
- **Background:** cream/celadon, warm tea and cool stone families. Multiscale layered low-chroma pigment, nested pale contours, thin periodic combs and long gentle waves. Compared to R5's flat ground, more visible marbling without taking the focal artwork's saturation. Draft ground contrast and portrait medallion spacing were reduced after actual render inspection.

No claim of historical certification, artistic mastery, or measured chemistry. Sharply preserved pigment boundaries remain the inverse-film model's strength. R5's heuristic score remains transparent but is not a human art score.

## Independent reproduction

At `web/blood`, compile exact R5 baseline and new R6 native WASM, then:

```sh
EBRU_R5_WASM=/path/to/r5.wasm EBRU_R6_WASM=/path/to/r6.wasm node reference/r6/qa-art-layouts.mjs /tmp/r6-art
```

The script compares both R5 classic and smart legacy plans and raw images byte-for-byte across all 11 styles, three palettes, two familiar seeds. It checks unchanged delegation to R5 on six styles. It validates new families on non-example fixed holdout seed sequence 1013–1030, three palettes and five ratios (1:2, 9:16, 3:2, 16:9, 2:1), operation budget, palette exactness and coverage. Actual antialiased family sheets and R5/R6 comparison images are saved as evidence. Foreground-connected-component area and edge gradient statistics are diagnostics, not semantic segmentation or proof of human aesthetics.

Final source SHA256: b483e81348621b4c17c5a51b9fd89734bf047f173c31b1b508e59d9dff518437

## Actual sealed validation

- Blood check, 34/34 native tests, zero lint findings, release WASM. 8 malformed exported-API requests rejected.
- 66 style/palette/seed fixtures compare **both** legacy planners and raw pixels byte-for-byte versus exact R5; 36 R6 unchanged-style delegations identical to R5 smart.
- 225 new real holdout plans and raw renders passed across 5 refined styles × 3 families × 3 palettes × 5 aspect ratios. Minimum actual pigment coverage 93.09%; all opaque and zero off-palette pixels; maximal 487/512 operations. Median planning 4.31 ms, p95 12.84 ms in shared cloud CPU/WASM runner; not browser or RTX FPS.
- 15 real antialiased families at 360×240 and 15 at 180×320 were generated from fixed holdout seeds and inspected. Each flowering style has visible distinct 1/2/3 composition families, confirmed on the landscape raw raster: the deliberately simple threshold/dilation component diagnostic found exactly 1, 2, and 3 substantial blossom components across each style's three heldout layouts. Portrait layouts were visually inspected; every pair of different families passed the raw foreground mask XOR test (>1.2% of all pixels) when applicable.
- Both original example seeds 1428 and 8031 visibly change family in every refined style. Şal strong-neighbor edge share (RGB normalized distance above .15 over adjacent pairs) declined 20.26%→8.89% and 21.27%→9.56% respectively (~56.12% and ~55.04% relative reduction), objective corroboration of fewer fine high-contrast edges, not proof of aesthetic superiority or physical fidelity.
- 10 before/after R5/R6 actual images, 30 holdout art images; evidence sheets are render results, not committed binary assets.

Exact tested R5 WASM SHA256: 896604e3a45cb0951af60ecc53e1d85d4bcda6523cdd51560e883059adcaff62. R6 WASM SHA256: 901fb2b80cabf7b8396813bd0953d133fa42231f21682ec1e16415ab486337dc. Full numerical results in `qa-art-layouts-evidence.json`. Integrated R6 engine/browser validation remains independently necessary.
