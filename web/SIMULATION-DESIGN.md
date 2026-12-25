# Ebru Atlası — current simulation architecture (v0.19)

## Shared scene and model

- Six culture profiles share one authoritative high-resolution pigment framebuffer, multilevel incompressibility approximation and world-scaled damped wave field. Dynamic low-grid material field records relative density, surfactant and coverage; local gradients modify flow and mixing before transport. All coefficients are artistic approximations, adjustable via bath/physics, not measured chemistry.
- Render pipeline shades the actual advected pigment, water-height normals, local environment reflection and contact shadows, with separate 90° orthographic and perspective cameras. Used canvas/PBR textures and geometry are original. Unpainted bath gets greater bounded reflection than opaque pigment.
- Pointer contact, rotation and tilt use actual ray hits, pen pressure if present, bounded motion smoothing. Independent flex strands and visible particle targets accompany actual pigment events; animation does not award progress or deposit extra pigment.
- Materials from market, prepared pigment and region jointly affect spreading/affinity/density. Dry tool moves water without drawing or spending. Practice never debits money, consumable or career reward.

## Gameplay and state

- Career, lesson and free each retain per-region drafts; IndexedDB persists validated actual RGBA plus limited metadata and restores resolution via resampling if necessary. Active undo history is bounded across regions. No personal data is transmitted; no remote storage is implied.
- Preparation/mixing, paper workflow/intermediate proof and gallery scoring are separate. Paper acceptance alone consumes a career sheet; cancelled or preview work does not. Local academy/competition use real actions and prints; no invented players.
- Motif guides are original overlay geometry, never part of pigment, assessment or PNG. Glossary cites cultural source context; actual historical technique and aesthetic inspiration are explicitly separate.
- Media is opt-in, bounded, silent video capture of game canvas only, independent natural sound effects, local output; no mic or camera. Accelerated WebM preserves encoded frame data by timestamp scaling.

## Quality gates

Verify modular tests, Vite, full desktop GPU smoke in HD and Ultra, manual browser playtest, source-vs-print proof, real local save/restore, stock preservation, and numerical field/batch equivalence. Report measured restricted test duration and display scale. Confirm visual quality with the actual player; avoid claiming calibrated physics, real chemistry or photorealism.
