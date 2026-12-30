# Akis R2 - contact sweep, settling and optical response
## Real footage reference
EvimDergisi / Nesime Kantar https://www.youtube.com/watch?v=MBDXNq9Ke1Y.
Frames 520.424-521.924 s: the needle pulls long coherent bands, and the previously shaped area remains approximately stable behind it. At 526.924 and 527.424 s the tool is away from the shown area; the pattern remains visually stable despite slight camera movement. These are qualitative observations, not a quantitative rectified comb timing fit. The low-Re marbling reference is Phys. Rev. Fluids 9, 110506 (https://doi.org/10.1103/PhysRevFluids.9.110506).
R1's video-measured spray approximation is retained.
## Physics
Fine direct needle/comb contact paths now sample according to tip radius, with at most 16 subsamples per input segment. Typical 45 model pixel movement / 3.5 px tip gives 15 samples instead of a hard cap of 3 for comb; extreme pointer teleport retains the frame budget and is not guaranteed fully contiguous. Damping ramps in only when direct tool contact stops, based on kitre and fluidity; independently rendered wave response and pigment mass are not directly damped. On solver idle, residual motion buffers clear to avoid ghost movement on next action.
Actual RTX 4060 GPU A/B (same 7-tooth path and material, 480 x 320 isolated lab):
- Starting release RMS 1.62475 old / 1.62479 new.
- 0.5 s RMS 0.37461 vs 0.13436; 1 s RMS 0.14109 vs 0.01345 (90.47% decrease).
- 1 s changed pixels after release 2952 vs 2034 (31.1% fewer).
- Film mass drift proxy <0.00001% both; final RMS zero both. No exact physical viscosity claim.
## Optics
Separate deposited film mask keeps pale/white paint separate from clear water; actual floor remains visible. Bound bottom reveal in thin pigment to 6%; restrained reflection and capped pigment transmittance, dense black stays dark.
First GPU round washed out the paint; second candidate accepted after fixed center samples with actual raw RGB and field coverage 1.0:
- Red raw 198,64,56: display chroma (max-min channel average) 161.03 unlit -> 211 under lamp 0.85.
- Blue raw 27,77,158: 170.44 -> 195.03.
- Near black raw 5,5,5: luma 0.78 -> 1.78, not a bright fog.
- A4 same workbench actual light-off chroma 101.69, on 127.30; previous R1 workbench on 99.09 was not fixed raw, so not exact isolated A/B.
- All five tray liners distinct in real GPU UI test. Clarity/lighting never modifies raw artwork.
272 unit tests, Vite build, A4 desktop GPU workbench acceptance all PASS. Exact video timing for comb, further holdout reference, human hand and realistic tool geometry remain open.
Dense drawing GPU gate PASS at 1920x1280: brush 60.30 presentation FPS, comb 60.16 FPS, 313 comb contacts. Short controlled test, not a long session guarantee.
