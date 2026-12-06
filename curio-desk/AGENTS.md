# Workspace & Agent Instructions (`AGENTS.md`)

## Project Overview
You are building a personal, interactive 3D wooden art desk portfolio in **Vite + TypeScript + Vanilla Three.js** (no React/Vue).
- Product requirements: @docs/product.md
- Technical architecture & data schema: @docs/architecture.md

## Coding & Architecture Rules
- **Strict TypeScript:** Avoid `any`. Define clean interfaces in `src/types/artwork.ts`.
- **Keep 3D and DOM Decoupled:** Never query DOM elements inside `src/scene/`. Emit state changes through `src/state.ts` and let `src/ui/` react to them.
- **Relative Asset Paths:** Always use `./assets/...` and set `base: './'` in `vite.config.ts` so the build works seamlessly on GitHub Pages subpaths.
- **Procedural Fallbacks First:** Until real `.glb` scans and `.webp` artworks are added to `/public/assets/`, render clean procedural Three.js placeholder meshes (a warm wood-textured tabletop plane, stylized clay-colored proxy shapes, and paper cards) so the scene runs immediately out of the box.

## Execution Plan (Work Milestone-by-Milestone)
Complete and verify each milestone before moving to the next:
- **Milestone 1:** Scaffold `World.ts`, `CameraRig.ts`, warm directional/point lamp lighting, subtle overhead breathing camera sway, procedural wooden table, and raycast hover highlights.
- **Milestone 2:** Implement `DeskBuilder.ts` reading `artworks.json`, spawning 2D art planes and 3D `.glb` loaders (`GLTFLoader` + `DRACOLoader`), plus click-to-inspect zoom and drag-to-orbit rotation.
- **Milestone 3:** Implement `MarginNote.ts` (sliding worn-paper story drawer + behind-the-scenes thumbnail viewer), `CategoryBar.ts` (`paper-origami`, `rough-sketches`, `originals`, `weird-art`), and `SoundManager.ts` with mute toggle.