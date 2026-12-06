# Technical Architecture (`architecture.md`)

## 1. Design Philosophy
Inspired by `henryjeff/portfolio-website`:
- **Strict Separation of Concerns:** The 3D Three.js world (`src/scene/`) and the 2D HTML/CSS UI (`src/ui/`) never manipulate each other's internals directly. They communicate via lightweight callbacks or a central state manager (`src/state.ts`).
- **Zero-Backend Static Output:** Builds cleanly via `npm run build` into `/dist` for GitHub Pages deployment.
- **Data-Driven Desk:** Every item on the table is instantiated dynamically from `src/data/artworks.json`. Adding new art never requires modifying scene code.

## 2. Directory & Module Map
```text
/
├── public/
│   ├── assets/
│   │   ├── models/        # Draco-compressed .glb files (desk.glb, clay trinkets)
│   │   ├── artworks/      # High-res .webp images (sketches, originals, origami)
│   │   ├── bts/           # Behind-the-scenes process images
│   │   └── audio/         # .ogg/.mp3 SFX (pencil.mp3, paper.mp3, clay.mp3)
│   └── draco/             # Three.js DRACOLoader wasm/js decoders
├── src/
│   ├── data/
│   │   └── artworks.json  # Single source of truth for all table artifacts
│   ├── types/
│   │   └── artwork.ts     # TypeScript interfaces for Artwork, Category, AppState
│   ├── scene/
│   │   ├── World.ts       # Main Three.js loop, renderer, resize handler, breathing sway
│   │   ├── CameraRig.ts   # Overhead default view + smooth lerp transitions + OrbitControls
│   │   ├── DeskBuilder.ts # Loads wooden desk & spawns 2D planes / 3D .glb meshes from JSON
│   │   └── Raycaster.ts   # Pointer hover lift/highlight + click selection
│   ├── audio/
│   │   └── SoundManager.ts # Web Audio / Three.js Audio unlock, SFX playback, mute toggle
│   ├── ui/
│   │   ├── MarginNote.ts  # TLOU-style sliding paper note + BTS photo strip
│   │   └── CategoryBar.ts # Minimal filter/camera-focus bar for the 4 subcategories
│   ├── state.ts           # Lightweight pub/sub store (selectedArtwork, activeCategory, isMuted)
│   ├── main.ts            # Entry point wiring World, SoundManager, and UI together
│   └── style.css          # Paper textures, margin note slide transitions, layout
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts         # Configured with `base: './'` for GitHub Pages compatibility