# Ebru Blood R4 optics — independent candidate
Base: R3 631f0f515640694e2ebe6f62945653dd4d71c4aa. Only `visual/atelier.js` changed for this candidate. No hand, no new assets, no network, no physics or PNG edits.

## Materials and optics
- Deterministic seeded value noise with knot warping, broad color variation, fine pores and plank variation replaces regular sinusoidal timber repetition. The liner now has subtle clouded metal patina and abrasion instead of a busy repeated pattern. Limewash and cloth use multiscale variation.
- Muted cobalt/ivory tiles, light cream plaster, balanced warm/cool illumination, softer brightness and revised metal/light response; geometry and all seven tools are retained.
- Shallow water shader uses actual 13.8 mm tray floor separation with refraction, weak Beer-Lambert absorption, dielectric Fresnel and world-anchored luminous pane reflection. Slight meniscus normal at tray edge only. This is a bounded static optical approximation, not a measured-fluid simulation.
- Pigment finish uses local multiscale granulation and same-plane wet reflection; it never samples adjacent pigment for finish and never modifies RGB/coverage canvases. At finish zero exact interior source color is retained. It does not alter the underlying raw PNG. No newly generated white border.
- R4 is a more coherent/stylized scene, not photorealistic. Geometry remains unchanged and detailed material capture/RTX testing remain open.

## Evidence
`reference/r4/capture.py` ran actual packed R3 and R4 Blood HTML in Chromium SwiftShader. Both used identical 280-action Taraklı. Both preserve raw canvas and yield identical SHA256 of PNG data URL: 757b09cc8a629c7026ea510c8bfab6ed9baa7b4e6c366f8851ab5ed69c91127e. No uncaught JS errors. Captures include empty/painted tray, top/perspective, and finish-off. `R3-R4-optics-compare.jpg` is a side-by-side contact sheet made from real browser captures.
- Same R4 scene finish 0→100 changed 128,138 pixels, max per-channel delta 42 (excludes UI slider). Default 35 is much gentler.
- `reference/r4/probe.py` creates an explicit test canvas/mask, not claiming the sample discs are authentic practice. Real shader outputs at filmFinish=0 exactly match 3 interior swatches: [238,228,204], [185,71,56], [21,63,80]; identical raw [238,228,204] in *bare* region correctly renders [148,147,136].
- Raw and mask bytes untouched, disposal removed renderer, seven tools, 200 bristles, 19 teeth, no hand, 243 draw calls and 64,908 triangles. Zero GLSL/console/page errors in this probe.
- Integrated R4 subsequently passed actual WebGL projected click, Escape rollback, 280-action pattern, top/perspective, raw invariance, disposal and new floral 348-action recipe, paper and 3B display. Actual RTX FPS not measured; no claim of complete physically accurate water or authenticated historic room.
