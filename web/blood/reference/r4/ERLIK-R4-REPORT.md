# Erlik — Independent R4 acceptance audit
## Verified input
- Integrated HTML SHA-256: da3d8fae843e4f780450735e510aaba5fd3ea34c758b474ff6f9f7fde590ac70
- Integrated Blood WASM SHA-256: a204c43fe3041d23f45c798ad8c694f6f96d477fbcddfbe9ed2944ca4cef1a64
- Reference R3 source/HTML untouched.
## Functional & numeric checks
- Actual R3 and R4 WASM, 240×160, 2 seeds × 8 legacy styles: all 16 plans and raw RGB bytes identical.
- New patterns 2 seeds × 3 styles, all deterministic, seeds differ, 348/350/458 operations for Lale/Karanfil/Sümbül. 9–10 palette colors; 0 non-recipe colors; opaque raw; AA display affects edges.
- Paper independently checked with a true ground-colored pigment, red pigment and clear ring: 301×199, 48,323 bare / 11,298 full ink / 278 fractional edge pixels. 10,282 actual ground-color pigment pixels retained. 3 unequal row partitions byte-exact. No bath RGB leakage; 5 distinct deterministic paper types; raw source unchanged.
- First paper browser check before floral/optics integration: actual local HTML Chromium; 5 types, mirror toggle, undoes/redo exact, cancel preview and print on Escape, 1500×1000 PNG, responsive and no errors. Additional 320,390,768 viewport checks had no horizontal overflow inside dialog or viewport.
## Aesthetic judgment
- Legacy geometric styles unchanged. New florals are significantly more recognizable than R3. Independent first visual review identified floating hyacinth blossoms; pattern worker added real pull operations to join stem to cluster. Exact final WASM seeds show stems connected. Lale/Karanfil read clearly, but profiles are stylized and repeated; background is pale deliberately, not measured historical style.
- Workshop optics are modestly improved: calmer wood and liner, clearer floor, blue tile contrast, natural bounded reflection. No hand, functional 3D scene retained. Props still simplified geometry with stylized shading; no photorealistic or historically authenticated claim.
- Paper preview smoother than raw center samples, subtle material variation; physical transfer, absorption, drying and paper mechanics not modeled.
- Numerical nonlinear lab separate from production. Physical calibration and measured real-world parity remain open, as does Unreal / RTX performance.
## Final sealed HTML actual Chromium
- R3 and R4 actual file URL opened under Chromium SwiftShader. 1310×667 3D screenshots collected of clear and Taraklı trays in perspective/top, identical seed. R4 makes a visible change in lighting and material (849,257–873,715 changed pixels across whole scene); this count is not a quality metric. R3 legacy plans/raw exact per core QA.
- R4 live projected tool click created one drop. Escape mid-drag rolled back exactly to original raw image, disposed renderer and restored controls. Taraklı and Lale 3D perspective/top worked; clarity/film changes did not alter raw. Every new floral style generated in real UI and transferred to the paper preview; closing paper retained raw.
- Zero page errors on both sealed R3/R4 runs. Audit suites exited code 0. Source hashes unchanged during final tests.
## Decision
**GO as independent R4 development candidate; NO-GO claiming final production-quality simulation.** No critical functional regression found in exercised paths. Next useful acceptance gates: actual controlled video observation of pigment expansion and tool-induced motion (rather than aesthetic-only scoring), coupled fluid/film solver validation, higher-grade workshop models/textures and real RTX test. Continue original Ottoman-only scope and tool-only preference.
## Reproducible evidence
Compact independent results: `audit-core.json`, `audit-paper.json`, `audit-browser.json`, `audit-baseline.json`. Repository reproducible tests: `qa-floral-r4.mjs`, `qa-floral-browser.py`, `qa-paper.mjs`, `qa-paper-browser.py`, `qa-atelier-r3.py`, `qa-finish-r3.py`, `reference/r4/capture.py` and `reference/r4/probe.py`. Actual rendered images and the independent audit scripts were retained locally; images are delivered separately from source.
