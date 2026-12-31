# R5 numerical flow, coupled to actual pigment coordinates

## What is implemented

The previous R4 numerical experiment was separate from the painting engine. R5 adds an optional recipe operation, kind 13, that runs a time-evolving, dimensionless 2-D streamfunction/vorticity model and **uses its inverse characteristic map to evaluate every earlier pigment operation**. It is not an image warp/filter applied to a finished screenshot: every categorical pigment sample is evaluated from the original operation list at its newly advected coordinate. The exact same transformation is applied to raw color, edge-only AA, the separate material-coverage mask, and optical paper transfer. R4 recipe kinds 0–12 remain unchanged.

    [13, cx, cy, radius, kitre, vx, vy, t]

Tray-height units and input bounds: aspect .5–2, center within rectangular bath, radius .12–.5, kitre 0–1, each velocity component ±.55, integration time 0–.25. Maximum twelve kind-13 operations per recipe. Each represents a separate unforced pulse initialized by a smooth compact streamfunction. Input velocity is deterministically limited to a magnitude of 1.15×radius per model-second and attenuated by .58+.42×clamp(wall clearance/radius,0,1). This prevents unresolved high-strain trajectories. It is not a measured air-flow speed or a real-world seconds conversion.

The solver is based on the R4 lab independently validated against analytic decay and nonlinear Jacobian exemplars:

    omega_t = J(psi,omega) + nu * Laplacian(omega)
    Laplacian(psi) = -omega
    u = (psi_y,-psi_x)

* Approximate free-slip rectangular walls, psi=omega=0; aspect-scaled solver grid, 17 vertical nodes and 9–33 horizontal nodes.
* [Arakawa's original three-form finite-difference Jacobian (1966)](https://doi.org/10.1016/0021-9991(66)90015-5), SSP-RK3 stepping, warm-start SOR Poisson iteration. Residual, CFL and finite-value limits checked, with fail-closed rejection.
* Save solved psi at every integration step (at most .0125 model seconds). Integrate the **chronological sequence backwards**, using time-interpolated Catmull-Rom streamfunction derivatives (not velocity bilinear interpolation), implicit-midpoint iterations. Interpolated streamfunction velocity has vanishing divergence within cell interiors and odd-reflecting ghosts keep the normal components zero on walls.
* The resulting 97×49 lattice stores two **coordinate displacements** per node, not color. Bilinear sampling, not repeated RGB filtering. For each cell, the Jacobian determinant is affine in local coordinates; check all four cell corners against [.55,1.45] and reject otherwise. Hence the accepted map has positive determinant throughout each cell. This does not prove exact area preservation or global fluid accuracy.
* A failure during preparation rejects render before pigment sampling; invalid diagnostic parameters or a failed numerical solve leave the diagnostic output untouched. Diagnostic export 'ebru_r5_grid' produces the exact same map as production given direction=0, nonlinear=1; direction=1 is an independent consistency reference.

Real marbling interfacial spreading and low-Reynolds-number tool motion are described in Sun, Bush, Spagnolie & Rycroft, [Hydrodynamics of marbling art (2024)](https://doi.org/10.1103/PhysRevFluids.9.110506) and [their original video](https://doi.org/10.1103/APS.DFD.2023.GFM.V0002). The normalized model viscosity is .0015+.0105×kitre. This is a provisional parameterization. No physical kitre concentration or real-world rheology is claimed. Existing R4 separately monotonic radius and elapsed controls for kitre, öd and pigment density remain available. The R2 video-frame measurements were partial, without an independently calibrated endpoint. See the separate R5 timing study. The new solver has no free-surface, depth, Marangoni/interfacial stresses, paint/bath/air coupling, buoyancy, shear-dependent material model, pigment chemistry, true physical paper absorption, or water/tool collision. Its deliberate preservation of categorical pigments approximates negligible diffusion on the drawing timescale. It is not equivalent to BiMocq² and should not be presented as exact physical video matching.

## Actual independent numerical and pigment tests

Run 'node qa-r5-physics.mjs ebru-core.wasm reference/r5/physics-grid-qa.json' after building Blood WASM. Evidence file reflects this source, not a simulated or fabricated tool outcome.

* Initial extended stress exposed a fold in an unbounded, tiny-radius, extreme-velocity candidate, which was rejected before delivery. Final velocity-support and wall-gap limits plus the determinant gate corrected this.
* 72/72 extreme forward and inverse test cases across aspects .5/1.5/2, radii .12/.28/.5, low/high bath viscosity, wall/center; all actual cell-corner determinants in [.714175,1.286594]. 24/24 corner stress cases across four aspects pass. This is a finite test matrix, not universal coverage.
* Moderate representative event, exact WASM forward/inverse: p95 error .000552 tray heights, max .002062; wall normal exactly zero. Centered finite-difference determinant absolute error p95 1.1253%, max7.9032%. Residual local area deviations are expected from map interpolation.
* Same event, solved nonlinear versus diffusion-only, displacement difference 3.3571% relative L2. Low/high kitre RMS displacement .012275/.008856, approximately 28% smaller at high kitre. Actual grid advection distinction and viscosity response, not an experimental material calibration.
* Actual 300×200 rendering of three pigments: 749 pixels changed, no off-palette RGB. Color populations 3884→3882, 2061→2074, 2828→2833 (maximum relative drift .631%). The latter color intentionally equals the bath color and remains a genuine pigment, confirmed by the separate coverage mask. Two chronological nonlinear operations generate a distinct result. Zero-time operation gives byte-identical image. Invalid parameters and 13-operation overflow reject.
* All four actual output modes (raw, AA, optical paper, coverage) byte-exact between whole tile and uneven 37/72/91 row partitions. Source core native suite passes, including explicit zero-time identity, malformed input and determinant fold rejection.
* Measured representative map 223 ms and ranged 124–355 ms under concurrent cloud WASM work. Map preparation per output tile and per operation is bounded but not optimized; this is **not** realtime CFD or an RTX benchmark. Opt-in and limited to twelve pulses; conventional kind-6 remains fast and unchanged. Shorter elapsed stages are cheaper. For future production consider time-frame/recipe map caching, greater spatial resolution and GPU acceleration after independent tests.

Use this as a development candidate, not acceptance of exact physical ebru. Independent visual test and timed reference measurements remain essential.
