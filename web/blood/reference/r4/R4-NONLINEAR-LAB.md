# R4 nonlinear flow lab — isolated experimental source, not shipped physics

R3's flow-grid-lab model integrated **linear** diffusion of prescribed initial vorticity, so it could not capture the interaction of vortices. R4 solves a nonlinear, unforced, fixed-rectangle 2D streamfunction–vorticity system:

    ω_t = J(ψ,ω) + νΔω,  Δψ = −ω
    u = (ψ_y,−ψ_x),  J(ψ,ω) = ψ_x ω_y − ψ_y ω_x.

The three-form finite-difference Jacobian follows the math of **Arakawa (1966)**, [original research DOI](https://doi.org/10.1016/0021-9991(66)90015-5): average centered and conservative discrete Jacobians. The implementation is original Blood, not copied code. SSP-RK3 updates vorticity with explicit viscous diffusion; each RK stage reconstructs streamfunction by warm-started SOR. Fixed ψ=ω=0 is an approximate free-slip wall, not a no-slip surface. Invalid data and excessive discretized CFL are rejected before writing output; Poisson residual is checked during and after the integration. The cap of 120 steps on grids up to 97×65 bounds work; very stiff/high-velocity cases reject rather than silently clip.

The motivation remains Sun et al., *Hydrodynamics of marbling art*, [2024 primary study](https://doi.org/10.1103/PhysRevFluids.9.110506). This lab does **not** simulate a thickened-water surface, paint/bath/air interfacial tensions, buoyancy, spreading or material chemistry. It does not use measured viscosities. Material coefficients and velocities are dimensionless candidate inputs. It is not a full free-surface physical simulator, exact video calibration, BiMocq², or a GPU implementation. It does not transport actual production pigments yet; preserve the sharp categorical pigment maps from R3 until coupled transport passes QA.

## Actual Blood 0.0.28 WASM verification

### Analytical single-mode decay
Initial ψ = .06 sin(πx) sin(2πy) on the unit square. Since ω = 5π²ψ, its Jacobian cancels. Therefore the exact solution scales by exp(−5π²νt). At ν=.005, dt=.005, t=.2, use the discrete initial ω as the normalization to measure temporal+spatial error in decay.

| Grid | Relative L2 error vs exact decay |
|---|---:|
|17×17|0.053652%|
|33×33|0.013463%|
|49×49|0.006014%|

### Nonzero analytic interaction
For ψ = ψ₁+ψ₂ with ψ₁=.034 sin(πx) sin(2πy), ψ₂=.019 sin(3πx) sin(πy), exact initial ω=5π²ψ₁+10π²ψ₂. Its exact initial Jacobian is 5π²J(ψ₁,ψ₂). Compare the computed first step difference divided by .001 seconds at ν=0 against that exact continuous derivative (interior only).

| Grid | Relative L2 nonlinear derivative error |
|---|---:|
|17×17|13.1227%|
|33×33|3.43472%|
|49×49|1.54030%|

Both tests display roughly second-order grid convergence; no claim is made of global convergence for arbitrary initial conditions or arbitrary boundary models.

### Compact interacting pulses (49×33, aspect 1.5, t=.2)
Three compact source streamfunctions, identical to R3 lab's initialization. The advection and diffusion-only comparisons use the same discretization, dt and ν.

| ν | Nonlinear advection | Δt | Kinetic energy ratio | Enstrophy ratio |
|---:|---|---:|---:|---:|
|0|yes|.005|0.999999881|0.999999756|
|.007|yes|.005|0.376681917|0.214404810|
|.007|no|.005|0.376955499|0.214763931|
|.015|yes|.005|0.173713134|0.076427848|
|.007|yes|.0025|0.376681918|0.214404884|

The kinetic-energy metric is the discrete quadratic form Σ ψω/2 and enstrophy is Σ ω²/2, ratios to their initial forms. Nonlinear and diffusion-only final ω fields differ by **17.7635% relative L2**, demonstrating a physically meaningful mathematical term that was absent. Half time-step difference is 2.41×10⁻⁶ relative L2. These are not statistical or experimentally measured performance improvements. Across tested cases the maximum measured wall-normal velocity is exactly zero; discrete interior divergence <1e−5; relative Poisson residual <1e−3; actual bounds in JSON. Invalid wall, NaN, short output, invalid Δt and unstable explicit diffusion all reject with untouched output. Typical compute ~0.5–1.1 s per 0.20 s of simulated 49×33 pulse sequence on cloud CPU WASM; not real-time and not representative of RTX graphics performance.

## Reproduction and integration
**Do not add the export to production or place this file directly in its core folder.** From web/blood/, after the supported Blood/clang environment is ready:

    mkdir -p /tmp/ebru-r4-nonlinear/core
    cp core/{main,flow,tile,floral,package}.blood /tmp/ebru-r4-nonlinear/core/
    cp reference/r4/flow-nonlinear-lab.blood /tmp/ebru-r4-nonlinear/core/
    sed -i 's/symbols: \[/symbols: ["ebru_nonlinear_lab", /' /tmp/ebru-r4-nonlinear/core/package.blood
    (cd /tmp/ebru-r4-nonlinear/core && blood check && blood lint && blood build --release --emit cdylib --target wasm32 -o ../lab.wasm)
    node reference/r4/qa-nonlinear-lab.mjs /tmp/ebru-r4-nonlinear/lab.wasm /tmp/ebru-r4-nonlinear/qa.json /tmp/ebru-r4-nonlinear/grid.json
    python reference/r4/render-nonlinear-qa.py /tmp/ebru-r4-nonlinear/grid.json /tmp/ebru-r4-nonlinear/qa.json /tmp/ebru-r4-nonlinear/fields.png

The QA script exits nonzero if its independent numerical gates fail. Python visualization is optional (Pillow). The nonlinear-grid-qa.json file includes actual measured numerical summaries. No compiled binary or raw captured grids needed in repo; reconstruct from source. The image is a bilinearly visualized signed **vorticity field**, not an ebru artwork nor a pigment-resampling implementation. Color scale common for first three panels, separate zoom scale for the difference. Next step: add time-resolved backward tracer coordinate maps, compare categorical pigment coverage/area to conservative baseline and retain barrier until real bath experimental measurements and runtime are independently validated.
