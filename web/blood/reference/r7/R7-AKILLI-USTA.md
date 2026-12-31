# R7 Akıllı Usta — çevrimdışı ders rehberi

`mentor-r7.mjs` is an independent Turkish learning module. It is deterministic and rule-based, and uses **actual Blood plans and action prefixes**, not a language model, network service, fake artist assessment, or generated bitmap.

## Actual operation guidance
- All eleven pattern styles, three original pigment collections, seed and the three available planners (Sanatkâr R6, Akıllı R5, Klasik R4). The current tray ratio is preserved.
- Group the real contiguous action sequence by meaningful kinds (pigment, comb, biz, curves, airflow, clear ring, broad brush). Initial pigment ground can be split into two exact prefixes; remaining long motif runs grouped at genuine action-category boundaries. At most eight stages. Every action is included exactly once, in original order.
- Per-stage operation count, tool recommendation, real pigment HEX swatches, and concise Turkish guidance. A genuine Blood rendered canvas is shown for the selected exact prefix. The mentor never claims an automatic mathematical comb/wave is exactly reproducible manually.
- Real current artwork operation count, remaining capacity, kinds, last operation, distinct deposited pigment colors. Comparison with the actual target plan prefix is exact at the recipe float32 level and same tray ratio. A matching prefix reveals the next actual operation; a nonmatching manual artwork receives a contextual rule-based suggestion. No aesthetic score or invisible semantic recognition. Spray operations may be indistinguishable from individual deposits: the UI explicitly says so.
- Select/back/next into the lesson, repeat another deterministic seed sample. All calculations remain local in the Blood engine.

## Safety and host contract
`mountMentorR7(host,container)` returns an idempotent cleanup function. All module-created DOM is scoped to that mount; host integration owns the modal shell. `host.plan(mode,style,theme,seed,aspect)` returns a real Float32Array; `host.preview(recipe,count)` returns its rendered HTMLCanvasElement (ImageData/object also supported). The mentor copies the preview to its local canvas. The read-only `host.snapshot()` returns the complete version-2 recipe. `host.apply(recipe)` is invoked only after separate explicit confirmation; the exact snapshot is rechecked after confirmation to prevent stale overwrite. It must return true after the host's own transactional validation. The selected target prefix, not the final recipe, is copied. Cancel/close invalidate asynchronous preview; the module never changes the live artwork during navigation. Cleanup removes the module UI. A host may omit apply for read-only use.

No storage, tracking, external network calls, or image-generation service; no automatic modifications or purchases. Module-generated canvas and recipe steps remain ephemeral.

## Verification

- `node reference/r7/qa-mentor.mjs` with compiled Blood WASM: 99 actual plan cases (11 styles × 3 planners × 3 seed/palette/aspect combinations, including 9:16 and 16:9), 2–8 contiguous stages, exact partition and pigment counts, exact-prefix checks at every stage, 12 manual/invalidation/limit logic checks, actual rendered prefix differs from final.
- `EBRU_HTML=/path/to/Ebru-Blood-R7.html python reference/r7/qa-mentor-browser.py`: real integrated standalone HTML in Chromium, not mock host. Navigating selected Lale lesson changed only local preview; main one-operation recipe/canvas preserved. Explicit two-step cancellation preserved main; confirmed apply loaded 102/275 operations; undo restored the complete original recipe and exact main canvas. Escape/reopen succeeded. Mobile 390px and 320px had no horizontal dialog overflow. Zero page errors.
- `EBRU_WASM=/path/to/ebru-core.wasm node reference/r7/qa-mentor-prefix.mjs`: independently reconstructed the actual target Blood plan using exported applied recipe settings. Its first 102 actions match exported recipe byte-for-byte as float32. The real 600×400 preview raw RGBA exactly matches direct WASM rendering (SHA256 `a2b9de19e17606942c1e2ba4e679a93b0620b484529b334b284fe3b42baf694e`).
- Test images are actual browser screenshots/renderer output, not products committed to source. Evidence JSON files are compact numerical/test receipts. Production engine/Windows/RTX and traditional master art evaluation not claimed.

Final module source SHA256: `86227079795dd25d4d96dfd91db91369cc07f647b84fc7b731497542e6faca8a`.

Final visual polish (second run): inner title “Ders rehberi” avoids duplicate modal heading, smaller desktop stage list keeps current-work advice visible, mobile card order presents the genuine preview before the lesson steps. Complete browser test rerun passed on the same integrated R7 HTML with the final module substituted in place (other modules unchanged). Actual 390px and 320px UI screenshots verified.
