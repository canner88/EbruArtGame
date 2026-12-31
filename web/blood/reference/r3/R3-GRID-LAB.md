# Experimental numerical viscosity lab — independent, not shipping
Unlike production kind-6 analytic pulses, the lab evolves a sampled vorticity grid. Three simultaneous compact streamfunction sources generate initial ψ and discrete ω=−Δψ. A bounded backward-Euler diffusion equation ωₙ₊₁−νΔt∇²ωₙ₊₁=ωₙ is solved by 50 Jacobi sweeps/step; then the streamfunction is reconstructed from Δψ=−ω by 600 SOR sweeps. Velocity components are discrete curl (ψ_y,−ψ_x). Fixed ψ=0 and ω=0 at walls approximate free-slip/no-through-flow, not the production pulse's smooth no-slip wall. No pressure projection is needed to reconstruct a divergence-free flow from ψ. Actual pressure is not computed or checked. No nonlinear vorticity advection, free-surface physics, actual chemistry, or fluid-to-pigment coupling; thus this is **linear unforced viscous diffusion of prescribed initial vorticity**, not a complete Navier–Stokes solver or BiMocq². It is not the production renderer.

The lab code is original and separated in core/flow-grid-lab.blood. It uses flow_group_valid supplied by production flow.blood. The experiment additionally lists ebru_viscous_lab in package.blood FFI. DO NOT copy that extra FFI into production. Compile optional target ebru-core-lab.wasm and use flow-lab-qa.mjs to reproduce. The shipping patch is flow.diff, which does not contain the lab or its FFI.

## Actual WASM measurements
49×33 mesh, aspect 1.5, dt=.05 seconds, six captures (all exit0). Rates below are dimensionless candidate, not empirical viscosity. 
| ν | time(s) | ω L2/initial | velocity RMS | relative Poisson residual | relative first-step diffusion residual |
|---:|---:|---:|---:|---:|---:|
|0|0|1|.125200|0|n/a|
|.001|.05|.957607|.122573|1.59e−6|4.66e−8|
|.007|.05|.792794|.110184|2.04e−6|1.18e−7|
|.007|.20|.486081|.080798|2.06e−6|n/a|
|.007|.60|.213362|.044062|3.37e−6|n/a|
|.015|.60|.088448|.022359|5.40e−6|n/a|
Maximum discrete interior divergence across all runs 5.96e−7; exact max wall-normal velocity 0. Node WASM runtime ~9–12 ms per full solve after initial 1.7ms. This small grid does not establish renderer throughput, real fluid relaxation or large-grid convergence. Larger grids/ν/dt need residual termination rather than fixed sweeps and adaptive step tolerance. Raw data evidence/flow-grid-lab-qa.json.
