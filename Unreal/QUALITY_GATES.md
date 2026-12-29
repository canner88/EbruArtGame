# Ebru Atlas — native Unreal quality gates (28 Dec 2026)
The Three.js prototype is a reference, not the production renderer. The native laboratory is a deliberately limited, testable internal tool. Do not ship it as the game, and do not count a successful automation run as photorealism.

## P0: Physics before art
- Keep pigment as a conservative premultiplied floating film; wave height/velocity are independent. Preserve the current GPU fixture and make every new method comparable against it.
- Next solver: true wall-aware drop forcing and explicit surface velocity/pressure, no-through walls, free-area budget and failure mode when the bath is full. Validate drops touching edges/corners, arbitrary overlapping pigments, repeat deposits, pigment mass before/after, absence of NaN/negative/overflow, and no global stretching/teleportation. Gate: measured old-pigment area drift <= 1% for calibrated contained and edge sequences, no fake correction hiding leakage.
- Reference calibration: real ebru footage and published thin-film tests already collected (Sun PRF 2024, Jaffer mathematical marbling). Extract radius-versus-time, onset, edge sharpness, relaxation, viscosity and surfactant response. Keep calibration tables in physical quantities with recorded uncertainty; distinguish measured values from artistic parameters. Classical ebru should exhibit surface displacement and crisp boundaries, not generic ink mixing.
- Local tool fields now respond to hand motion, but are prescribed. Match finger/brush/biz/comb path and speed; measure localized vs distant motion. Add actual pigment/brush load, held droplet, gravity/contact, wave response and tool geometry before claiming tactile realism.
- Benchmark native rendering on RTX 4060 Laptop GPU, 1024x768 and higher resolution, with 60 sec scripted drop + strokes, p95 frame time <= 16.7ms as target, record resolution, mode and actual adapter. Offscreen lab timing is not a packaged game benchmark.

## P1: Real 3D optical surface and workbench
- Replace flat HUD composite with actual 3D scene: separate physically based tray liner, layered clear shallow water, floating pigment material using GPU film coverage, and independent GPU wave-derived normals; reflection, transmission, meniscus and controlled backlighting on the real GPU. Retain high-quality 90-degree overhead view and angled camera; user controls zoom and tray formats.
- Use photograph-based visual reference, original PBR assets and approved Ottoman workshop direction. The visible liner should be authentic in clean regions, not fake opaque milky paint. Compare screenshots/video to the user's references; record visual QA honestly.
- Single Ottoman atelier initially, clean drawing area, minimal transparent quick controls. No era/country expansion until core interaction is good.

## P1: Hands and tools
- Handcraft is a project-only imported MIT reference animation and skeleton asset. Use its stylus contact and layered right/left fingers+wrists, retarget to realistic artist hands with Control Rig/IK; test hand-tool alignment, brush bristle flex, loading/flick/contact, mouse-controlled wrist and all angles. The reference rig includes props; don't pass it off as production art.
- Separate material definitions: brush, biz, comb, pipette, pigments, paper and tray; actual physical variations rather than cosmetic-only skins. Integrate in isolated test surface before adding user-facing shop and progression.
- No imitation of copyrighted graphics/music; user-supplied references guide design, original assets are used.

## Release gates
- Native integration and actual launch with performance and visual QA; input (mouse, touchscreen later), save/reopen artwork, resize/rotate/zoom, undo/redo, export; regression tests, no leaked GPU resources.
- Real artist-style workflow: preparation, pigment drops, tool strokes, paper transfer; only then add education/progression.
- Preserve original web/Unity versions, store evidence and decisions in existing project record, do not push until requested. Keep disk safe (14 GB free floor during build/test); no large external asset downloads without need.
