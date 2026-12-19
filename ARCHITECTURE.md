# Architecture

- packages/shared contains the 20 Hz deterministic simulation, data catalogs and command checks. It has no DOM, transport or LLM dependency. Solo runs it in-browser. Co-op ignores local saves.
- apps/server runs one simulation per Colyseus room. It accepts movement/attack intent, recipe selections, spell slots and host wave commands. The server owns positions, arena bounds, input expiry, cooldowns, damage, loot, revival, inventory and phase transitions. Incoming messages are size/rate limited. Clients receive ten snapshots per second plus cosmetic events. Rooms have four seats, no database and no accounts.
- apps/client presents the Vietnamese UI and Three.js scene. Static scenery uses instancing. Actors interpolate snapshot positions. Rendering targets 30 frames/s, caps resolution at 1100 by 840 and avoids textures, dynamic shadows and postprocessing.
- scripts/pack.mjs embeds the Vite build in one HTML file. The Node server serves that file and WebSockets on one port. The file also runs solo under file://. No hosting credentials are needed for local use.
