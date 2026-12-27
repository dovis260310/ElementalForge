# MVP status

M0–M6 implemented on feat/game-mvp. One arena, solo and hosted co-op, recipes and spell book, three enemy types, team progression, five waves, boss, replay, touch controls and single-file build.

Valley update (protocol 4) — golden meadow, towers, palms and animated waterfall. Manual casting works in camp and combat. Right mouse narrows aim, left mouse channels, and Space remains optional. Added rotating glyphs, dual trails and a short defeat animation.

Automated coverage: simulation, invalid inputs, inventory and cooldowns, all recipe tuples, defeat/reset, five-wave victory, room ownership and free aiming, windup, ground blasts, misses and a four-seat network test with synchronized empty casts and kills. Browser smoke checks: software WebGL, 360px layout, mouse aiming, simulated touch, solo crafting/combat, two-tab co-op and shared kill. Network test covers voluntary leave and rejoin, not forced outages.

Not verified on a physical 3 GB laptop, touch hardware, Docker or an Internet host. Initial JavaScript exceeds Vite's 500 kB warning threshold. No public deployment or permanent co-op progression.

The `play/` directory includes the Sunvale solo build and a gameplay screenshot. The HTML was verified byte-for-byte against the output of `npm run build`. Refresh this snapshot from `apps/client/dist/ElementalForge.html` when publishing a new playable build.

## Sunvale web graphics

Replaced the low-poly presentation with a panoramic valley, instanced grass, textured characters and first-person hands. Added scalable rendering, dual spell trails, a timed boss warning and a compact Vietnamese HUD. The shared damage radius and timing are unchanged. No protocol or save migration is needed.

Verified with Node 24 and software WebGL on Chromium. Typecheck, 17 tests, the four-client network test and the hosted/offline asset test passed. A solo run cleared wave five with 25 kills. Two browser clients completed wave one together, including a 360×800 simulated touch client that opened the forge and left the room. The offline snapshot matches the build byte for byte. Both screenshots in play/ show gameplay.

The offline HTML is about 3.11 MB. The JS bundle is about 763 kB before gzip and 207 kB after gzip. Vite still warns about the 500 kB chunk threshold. Frame rate on physical phones and low-memory laptops remains unmeasured. The character art turns toward the viewer and does not have a full 3D skeleton.
