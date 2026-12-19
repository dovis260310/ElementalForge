# MVP status

M0–M6 implemented on feat/game-mvp. One arena, solo and hosted co-op, recipes and spell book, three enemy types, team progression, five waves, boss, replay, touch controls and single-file build.

First-person update: riverside forest, mouse lock or drag, touch look, camera-relative movement, radar, spell effects and defeat bursts. Protocol 3 adds server-side aim selection and cosmetic combat events.

Automated coverage: simulation, invalid inputs, inventory and cooldowns, all recipe tuples, defeat/reset, five-wave victory, room ownership and four-seat network test including a synchronized aimed kill. Browser smoke checks: software WebGL, 360px layout, mouse aiming, simulated touch, solo crafting/combat, two-tab co-op and shared kill. Network test covers voluntary leave and rejoin, not forced outages.

Not verified on a physical 3 GB laptop, touch hardware, Docker or an Internet host. Initial JavaScript exceeds Vite's 500 kB warning threshold. No public deployment or permanent co-op progression.
