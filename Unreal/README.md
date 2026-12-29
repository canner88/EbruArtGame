# Ebru Atlas - Unreal Engine 5.9.0

G1 native C++ foundation. All previous Three.js/Electron and Unity work remains outside this directory and is not modified. The new project contains no finished fluid simulation or production art yet.

Build the EbruAtlasEditor Win64 Development target using the installed UE5.9 Build.bat and this .uproject. The native smoke test is EbruAtlas.Foundation.NativeModule. Next: G2 isolated RDG/HLSL thin pigment film lab before any scene/hand assets. See ../UNREAL_MIGRATION.md. Handcraft is separately staged; no automatic plugin or model import.

Validated: G1 NativeModule and G2a GPU DoubleDrop passed on RTX 4060 (D3D12/SM6). New global shader is compiled by EbruSurface module. GPU readback gives red area proxy 9852.432 -> 9850.914 (0.0154% relative drift), blue 3216.554. 2/2 UE automated tests passed. This remains an isolated experiment, not an interactive simulator.

G2b: progressive off-center drops and conservative closed-domain GPU flow. 3/3 native tests passed. See G2_LAB.md for measured results and limits.

## Native surface lab
Double-click Open-EbruLab.cmd on Caner's Windows system. This launches real UE5.9 native runtime, distinct from Three.js. 1024×768 GPU film; left click drops, wheel changes size, right drag local flow, Shift vortex, Space global prescribed flow, R reset. G2e reports and native screenshot under Saved/Automation. Handcraft reference assets imported and validated, not yet retargeted. See G2_LAB.md for numerical tests and current limitations.

Current G2f controls: 1–8 pigments, Z/X/C tools, T liner, L backlight, A example, P PNG, R reset. Actual export Saved/Artworks. QUALITY_GATES.md sets native production acceptance criteria, explicitly separate from lab.

G2g verified eight native GPU/asset tests. Multi-drop boundary mixing 45.99% lower vs bilinear; repeated area error 3.2% still above release quality. The laboratory screenshot is not final art. See QUALITY_GATES.md.

## Actual 3D workshop (G3d)
Open-EbruWorkshop.cmd launches real native UE5.9 3D workshop. Left click drops/3D pigment pots, right drag biz/comb/vortex Z/X/C, V overhead/angled, Ctrl-wheel zoom, wheel radius, T liner, L backlit panel, A deterministic sample, P paper PNG, R reset. Open-EbruLab.cmd is separate diagnostic lab. G3_LAB.md holds measurements/known gaps; QA drawings remain under Saved/Automation/G3d-Lab. Photoscan sources: SourceArt/PolyHaven/provenance.json (CC0).
