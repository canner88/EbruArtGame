# Ebru Atlası — web development guide

- Modify `web/` only; the original Unity sources are historical and remain untouched.
- Preserve a clean drawing surface and all controls inside Ayarlar. Six current themed studios; do not add rooms without an explicit scope change.
- Keep the existing GPU pigment solver, actual drawing operations, regional material/tool profiles, separate practice/career state, and no-real-money economy. Do not copy proprietary game assets, photographs, protected music or closed engines.
- Module boundaries: `fluid.js`, `film-flow.js`, `surface-wave.js`, `water-optics.js` physics/optics; `atelier.js`, `regional-ateliers.js`, `studio-materials.js` presentation; `held-tool.js`, `hand-rig.js`, `brush-motion.js`, `tool-control.js` hand/brush; `prep*`, `paper*`, `academy*`, `mastery*`, `culture*`, `studio-media.js`, `draft-vault.js` independent systems; `app.js` orchestrates existing UI and state.
- Run targeted tests, then `node verify.mjs` and isolated Electron QA through the real entry point. A successful build is not a visual acceptance. Verify HD and Ultra, report measured FPS and display scale separately from physics or batch benchmarks.
- Use a non-user QA profile for purchases, score, saves and recording. Never expose or push private local profiles, logs, drafts, keys, or build artifacts.
- Keep original references/licences and documented uncertainty. Preserve current artwork on version changes; do not close an active user's drawing without saving. No cloud upload, fees, monitoring or remote push unless requested. For authorized push, check origin and current remote head, review staged files for secrets, use non-force push and verify remote commit.
