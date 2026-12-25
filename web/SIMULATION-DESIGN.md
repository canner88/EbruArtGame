# Ebru Atlası — current simulation architecture (v0.20)

## Shared scene and model

- Ten culture profiles share one authoritative high-resolution pigment framebuffer, multilevel incompressibility approximation and world-scaled damped wave field. Dynamic low-grid material field records relative density, surfactant and coverage; local gradients modify flow and mixing before transport. All coefficients are artistic approximations, adjustable via bath/physics, not measured chemistry.
- Render pipeline shades the actual advected pigment, water-height normals, local environment reflection and contact shadows, with separate 90° orthographic and perspective cameras. Used canvas/PBR textures and geometry are original. Unpainted bath gets greater bounded reflection than opaque pigment.
- Pointer contact, rotation and tilt use actual ray hits, pen pressure if present, bounded motion smoothing. Independent flex strands and visible particle targets accompany actual pigment events; animation does not award progress or deposit extra pigment.
- Materials from market, prepared pigment and region jointly affect spreading/affinity/density. Dry tool moves water without drawing or spending. Practice never debits money, consumable or career reward.

## Gameplay and state

- Career, lesson and free each retain per-region drafts; IndexedDB persists validated actual RGBA plus limited metadata and restores resolution via resampling if necessary. Active undo history is bounded across regions. No personal data is transmitted; no remote storage is implied.
- Preparation/mixing, paper workflow/intermediate proof and gallery scoring are separate. Paper acceptance alone consumes a career sheet; cancelled or preview work does not. Local academy/competition use real actions and prints; no invented players.
- Motif guides are original overlay geometry, never part of pigment, assessment or PNG. Glossary cites cultural source context; actual historical technique and aesthetic inspiration are explicitly separate.
- Media is opt-in, bounded, silent video capture of game canvas only, independent natural sound effects, local output; no mic or camera. Accelerated WebM preserves encoded frame data by timestamp scaling.

## Regional simulation and creator tools (v0.20)

- Ten region profiles apply independent, bounded play-oriented bath coefficients and genuine GPU deposit/flow operations; four original fictional atelier profiles are explicitly separated from documented heritage. Africa specifically draws on West African textile geometry. Free practice preserves career economy; task completion requires actions and an accepted print. Iran border printing and India reserve masks modify actual paper output.
- Thirty per-region/mode drafts persist independently. Portable .ebru exchanges validated full-resolution RGBA with a versioned CRC32 container and explicit import confirmation; the checksum is not encryption or authentication. No personal inventory or profiles are included.
- Precision view anchors zoom to a ray hit, pans without drawing and preserves camera projection. Pigment picker samples the authoritative pigment target without reflections; absent/failed samples do not overwrite the selected colour. Named physics profiles apply the real coefficients on demand.
- Photo capture temporarily changes renderer/camera resolution and hides transient helpers; PNG dimensions are verified and render state restored in finally, including cancel/error. Export remains an explicit local action.

## Quality gates

Verify modular tests, Vite, full desktop GPU smoke in HD and Ultra, manual browser playtest, source-vs-print proof, real local save/restore, stock preservation, and numerical field/batch equivalence. Report measured restricted test duration and display scale. Confirm visual quality with the actual player; avoid claiming calibrated physics, real chemistry or photorealism.
