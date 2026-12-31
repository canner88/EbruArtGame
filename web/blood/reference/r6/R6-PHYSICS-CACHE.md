# R6 — deterministic nonlinear coordinate-map cache

## Design and safety

R5 time-evolves a dimensionless nonlinear flow, then maps output pigment coordinates back through the chronological streamfunction sequence. Previously every raster tile, coverage pass, and paper-print pass solved all those coordinate fields again; AA even solved the same fields twice within one tile. R6 preserves the R5 physics equations, numerical gate, F32 coordinate maps and operation sampler. It does not cache colors, filter finished images, approximate fields, or substitute fake JS pigment simulation.

* The existing real Blood WASM 'ebru_r5_grid' computes each missing event map (97×49 coordinate displacement pairs, inverse direction, nonlinear mode). A private per-WASM-instance LRU caches each immutable 9-float key (eight event scalars plus exact F32 aspect) and map. The key is constructed from the F32 bits; no rounded time, radius, or aspect buckets. Different elapsed input yields a new map and preserves the other eleven cached fields. Same exact aspect at different absolute raster size reuses the map. The cache is not persisted, sent to a server, or shared across workers.
* Cache bound: at most 24 entries, each (97×49×2+9)×4 = 38,060 bytes of typed-array payload, total 913,440 bytes per instance. Map/list/string metadata and temporary WASM/JS buffers are additional bounded overhead. Input remains capped at twelve nonlinear events per recipe. During one draw, temporary input arrays can hold at most twelve fields; promotions/misses are staged and committed only after native rendering succeeds. No successful cache entries or counters are modified on failure. Eviction checks chronological LRU and recomputes the original field exactly if requested again.
* New 'ebru_r6_render_prepared' receives operations, chronological slot indices, original F32 key metadata and cached Blood maps. Native code validates dimensions, output length, operation limit, per-event identity, slot range/order, map shape, bilinear determinant gate, finite mapped coordinates, tray bounds and wall normals, before writing the pixels. Metadata binding prevents accidentally reusing the wrong event/aspect. This is an internal engine transport ABI rather than a cryptographic authenticity mechanism for deliberately forged arbitrary coordinate maps. It does not claim physical calibration.
* Raw full/tiled, edge AA full/tiled, paper pigment RGB/alpha and material coverage share exact inner Blood routines. Legacy native direct exports remain; AA computes preparation once. No formula changes to kind 0–13. No nonlinear path is touched for a recipe without kind 13. R5 WASM can still be opened by the new JS wrapper using its old native API automatically.
* Worker cancellation protocol remains unchanged: active draw cancellation terminates its WASM worker and creates a clean worker; no cache survives and no stale output is authorized. Existing token/version controls reject late results. All temporary explicit WASM allocations in the new draw helper are released in reverse order even if one allocation or the native renderer fails. The old R5 renderer remains available as compatibility fallback.

## Actual 12-event Node WASM comparison

Baseline exact R5 commit 49e5d3e0f2fc791fa9238db825a4798fe6171843; same 300×200 categorical recipe, twelve distinct nonlinear events. Actual R5 and R6 compiled Blood WASM via the same JS wrapper. Three interleaved measured samples per mode, median shown; timings are cloud CPU, not RTX, and include cache transport and native validation.

| Mode | R5 median (ms) | R6 warm median (ms) | Reduction |
|---|---:|---:|---:|
|Full raw|1135|23|97.98%|
|Full AA|2273|23|98.97%|
|Raw rows|1101|9|99.17%|
|AA rows|2520|13|99.50%|
|Paper RGB+coverage|1193|24|98.01%|
|Coverage mask|872|22|97.46%|

Every compared byte was identical (native categorical result, AA, alpha and coverage). Cold raw timing separately observed 1007 ms (R5) versus 1196 ms (R6): the new path is not guaranteed to accelerate first-ever raw render. R6 no-LRU cold AA observed 874 ms; eliminating duplicated preparation helps this path. Exact first-time timings vary with concurrent CPU load. No claim of a 98% improvement to overall app FPS or arbitrary automatic drawing: the optimization targets repeated expensive nonlinear flow preparation specifically.

## Actual file:// Chromium application and workers

Same real R5 UI and recipe import, 12 distinct nonlinear events, 9:16 tray, ordinary app two-worker settle at 1200-px long edge. R6 uses the identical UI with the cached WASM/engine.

| Actual browser operation | R5 (ms) | R6 (ms) |
|---|---:|---:|
|Cold recipe import|3973|2333|
|Repeated same recipe median, three samples|4620|250|
|Edit only latest elapsed parameter|5132|295|

The real repeated-import improvement was 94.60%. Final canvas PNG data and paper-preview PNG data hashes were exactly identical R5 to R6. Undo restored the original artwork byte-exactly; no page errors. These are measured real browser workers, not a headless Node approximation, but executed on cloud Chromium CPU rather than user's home/work PC. A separate actual browser test interrupted a cold 12-pulse import with Clear (no late stale result, exact recovery), and canceled a real high-resolution paper PNG export with Escape (no download; reopened print and source canvas exact). Zero page errors.

## Regression and bounded memory tests

* Original 11 R5 plan arrays, raw raster and full AA byte-identical at same seed. Existing 32/32 native tests and lint pass. All four output modes remain byte-exact through uneven 37/72/91 row partitioning.
* 78 explicit Node assertions, including 12-event warm paths, same-aspect reuse, different-aspect misses, single elapsed edit with eleven hits, undo and no-mutation invalid transaction. Direct new ABI malformed keys (old aspect/wrong event), slots, NaN/folded/out-of-wall coordinates, wrong sizes and mode all reject with the output sentinel untouched.
* 48 distinct short event identities forced eviction at 24; the evicted event recomputed byte-exactly, with 49 total real map solves. At stress completion the cache held precisely 913,440 typed-array bytes. This specific run's WASM linear-memory high-water was 1,376,256 bytes (initial 1,114,112), and the 12-event mixed benchmark observed 2,031,616 bytes. This is not an upper bound on memory for 2048×2048 rasters or all JS/browser overhead.
* Raw invalid late event (after valid fresh miss), 13-event cap, nonfinite input, invalid row range preserve cache fields and leave previous result exactly reproducible.

## Reproduce

Build the R6 core as normal with Blood 0.0.28. Verify previous R5 WASM from sealed R5 checkout or HTML. Run:

    node qa-r6-cache.mjs <R5.wasm> ebru-core.wasm reference/r6/physics-cache-qa.json
    EBRU_R5_HTML=<R5.html> EBRU_R6_HTML=<R6.html> CHROMIUM_PATH=<actual> EBRU_BROWSER_JSON=reference/r6/physics-cache-browser-qa.json python qa-r6-cache-browser.py

    EBRU_R6_HTML=<R6.html> CHROMIUM_PATH=<actual> EBRU_CANCEL_JSON=reference/r6/physics-cache-cancel-qa.json python qa-r6-cache-cancel.py

The browser script times a visible settle-state transition, not delay/polling estimates. Current measured result files are included. R6 remains an opt-in numerical-coordinate feature; no claims of exact physical video matching, realtime CFD, or measured hardware FPS. Future work may avoid repeated transfer of shared maps across independent worker instances and optimize pixel-sampling complexity for dense 512-operation art.
