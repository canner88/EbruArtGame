# Blood R4 — floral pattern subsystem

## Design
Adds style IDs 8 (Lale esintisi), 9 (Karanfil esintisi), 10 (Sümbül esintisi); existing style IDs 0–7 and operation format are preserved. An original composition inspired by Turkish flower marbling, not a reproduction of any artwork or a claim of historical masterwork accuracy. A lightly colored sparse marbled ground (actual drops with two rake passes) sets off three elongated flower motifs. Count adapts to geometry: one in portrait, two in intermediate, three in landscape. Deterministic seed offsets, scale, and rotation vary the placements; center tulip receives a distinct nested outer ring.

All blossom and stem colors are discrete pigment drops. Each shape is pulled using the existing localized kind-4 biz operation and actual inverse Blood field, short consecutive steps with tapering influence, deliberately producing pointed tulip petals and leaves, a scalloped carnation fan, and five bilateral banks of violet-blue hyacinth clusters. Last revision adds a green calyx drop and 12 genuine downward needle pulls per hyacinth to connect the bloom with its stem rather than leaving a floating cluster. No additional shader shape, sprite, mask, or direct image compositing. All palette values come from explicit RGB values recorded in the drop operations, including subdued new ground pigment categories.

## Source
- core/floral.blood: new planner, helpers and motion envelope native test.
- core/main.blood: new style dispatch and range, extend deterministic and geometry checks while retaining existing assertion for styles 5–7.
- qa-floral-r4.mjs: actual WASM legacy byte equality, new styles matrix, deterministic operation, palette/coverage/edge-only AA.

## Measured evidence
- Blood check, test (25/25), lint (0 findings), WASM release build pass.
- Legacy 48 recipe/renderer comparisons across existing styles 0–7, three themes, two seeds: operation bytes AND 120×80 raw RGBA byte identical to R3.
- 30 floral render cases: 3 styles, 3 themes, two seeds; theme 0 also 0.5:1, 1.5:1, 2:1. All deterministic, seed-sensitive; within operation ceiling, drop and needle centers within tray, zero unexpected raw colors, all pixels opaque, binary coverage mask.
- Six antialiased actual 480×320 outputs (same two seeds); antialias never changes non-edge pixels. Generated contact sheet and JSON separate.
- Recipe sizes at 3:2 = 348, 350, 458; maximum at 2:1 = 476 (512 ceiling). Existing ABI and all operations unchanged.
- Coverage is deliberately lower than R3 dense abstract styles to allow pale floral ground; coverage includes actual inserted pastel pigment; raw unpainted ground has no hidden paint value.
- Final candidate source hash (floral.blood): 6bba3c007c990363b46f0c89c4fae898e0b65d19d4e4fd4f0da08b6422777ade; standalone exact build WASM SHA-256 902ebd59d18bccbd5c8b01504d52d6d56fe9ea1a25deec1239017495cc7904fe.

## Qualification
These are procedural approximations to the character of traditional floral marbling. They do not prove physical brush/viscosity calibration, museum-grade authenticity or exact visual parity with a real artist; motion/needle shapes are still analytic. Flower silhouette is stylized. Live Chromium UI and 3D integration are root/Erlik scope. No push performed.
