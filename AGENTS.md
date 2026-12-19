# Developer instructions

- Read TASKS.md and PROGRESS.md before working. Read only the code and design relevant to the current milestone.
- Implement authorized milestones in order. Keep changes focused, preserve existing behavior, reuse modules and avoid unnecessary dependencies.
- Use strict TypeScript, shared contracts, deterministic rules and server-authoritative state. Validate untrusted network inputs at runtime; never trust client damage, mana, inventory or position.
- No LLM calls at game runtime. No secrets in source or committed environment files.
- Run relevant tests, typecheck and build automatically; fix failures before delivery. Report observed results and remaining issues honestly. Do not require the owner to manually execute routine technical checks.
- Keep PROGRESS.md updated with concise facts. Work on a review branch where possible; do not overwrite unrelated work or merge without authorization.
- Keep assets lightweight, original or properly licensed. Favor low-poly, reused meshes/materials, capped pixel ratio and measured performance.
