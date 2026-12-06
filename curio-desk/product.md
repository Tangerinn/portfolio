# Product Requirements Document (`product.md`)

## 1. Vision & Core Concept
A tactile, first-person 3D interactive art playroom inspired by *The Last of Us Part II*'s workbench and journal inspection screens and Henry Heffernan’s spatial 3D desk portfolio (`henryheffernan.com`).

* **Primary Goal:** Showcase personal, non-commercial artwork—rough sketches, finished pieces, origami, clay trinkets, and experimental ("weird") art—in a quiet, lived-in wooden studio table environment where the art remains the undisputed focal point.
* **Atmosphere:** Warm, understated, and physical. No commercial pricing, no resumes, and no bio clutter—100% focused on the artifacts, their creation stories, and behind-the-scenes process.
* **Portfolio Value:** Demonstrates creative engineering, 3D web graphics, spatial audio, and custom asset pipelines on GitHub.

---

## 2. Visual Direction & Camera Experience
* **POV & Framing:** First-person overhead/angled camera looking down at a textured wooden studio table lit by a warm desk lamp. Subtle ambient breathing camera sway creates life without obstructing any pieces on the desk.
* **Surface & Lighting:** Warm wood grain tabletop with baked/soft contact shadows, muted ambient room falloff, and gentle hover highlights (a subtle lift or warm rim light) when pointing at an inspectable piece.
* **2D vs. 3D Art Representation:**
  * **3D Clay Trinkets:** Photogrammetry scans exported as lightweight, Draco-compressed `.glb` models resting physically on the wood surface.
  * **2D Sketches, Originals & Paper/Origami:** High-resolution 2D textured planes with subtle paper thickness, natural drop shadows, and slight organic tilt/stacking on the table.

---

## 3. Core Features & User Flow

### A. Table Navigation & Subcategories
Four curated zones or filterable desk trays accessible via a minimal, unobtrusive diegetic/corner UI:
1. **Paper & Origami** — Folded paper sculptures, modular origami, paper crafts.
2. **Rough Sketches** — Unpolished studies, pencil drafts, sketchbook pages.
3. **Originals** — Completed illustrations, paintings, and finished works.
4. **Weird Art** — Experimental, unconventional, or playful oddities.

Selecting a category either smoothly glides the camera to that section of the wooden table or rearranges/spotlights the matching pieces on the desk.

### B. Artifact Inspection Mode
Clicking any piece on the desk transitions the camera smoothly toward the item (or lifts the item toward the camera):
* **3D Clay Trinkets:** Full 360° drag-to-orbit inspection (`OrbitControls` with damping) so visitors can examine hand-sculpted details from every angle.
* **2D Artworks:** Crisp zoom-in inspection view preserving paper grain and brushwork.
* **Dismissal:** Pressing `Esc` or clicking outside returns the camera smoothly to the overhead desk view.

### C. *TLOU*-Style Margin Notes & Behind-the-Scenes
When an artifact is inspected, a worn-paper **Margin Note** drawer slides smoothly onto the side of the screen (leaving the artwork unobstructed):
* **Handwritten-style Story:** Author-written notes on inspiration, mistakes, mood, or meaning behind the piece.
* **Behind-the-Scenes (BTS) Strip:** Expandable thumbnails showing work-in-progress photos, raw clay stages, reference sketches, or crease patterns.
* **Metadata Tag:** Title, medium (e.g., *Air-dry clay*, *Graphite on 120gsm paper*), and creation date—no prices or "for sale" indicators.

### D. Tactile Sound Design (Spatial & UI Audio)
Minimal, ASMR-grade audio feedback using Three.js Positional Audio / Web Audio:
* **Interactions:** Soft graphite pencil scratch when opening/turning margin notes, subtle paper rustle when inspecting sketches/origami, and a muted ceramic/clay tap when selecting 3D trinkets.
* **Controls:** Persistent, unobtrusive mute/unmute audio toggle in the corner (respecting browser autoplay rules by unlocking audio on first click).

### E. Phase 2 Expansion: Corner Record Player
* A 3D turntable resting at the upper corner of the wooden desk.
* Clicking the turntable drops the needle (with subtle vinyl crackle) and plays original piano and acoustic guitar recordings made by the artist, with minimal track-skip and pause controls.

---

## 4. Technical Architecture & Stack
Modeled after Henry Heffernan’s clean, low-overhead architecture, adapted for an art-first table:

* **Build Tool & Language:** **Vite + TypeScript** (compiles to static assets for zero-cost hosting on **GitHub Pages**).
* **3D Engine:** **Three.js** (Vanilla Three.js scene graph, raycasting for hover/click detection, `GLTFLoader` + `DRACOLoader` for compressed `.glb` scans, and smooth lerp/tween camera interpolation).
* **3D Modeling & Texture Baking:** **Blender** for building the wooden tabletop, desk props, and optimizing/decimating phone photogrammetry scans (Polycam / Kiri Engine) to `< 1.5 MB` per `.glb`.
* **Audio Engine:** **Three.js `PositionalAudio` / Web Audio API** for spatial desk sound effects and Phase 2 music playback.
* **Margin Notes & HUD Overlay:** Semantic **HTML5 + CSS3** (custom paper textures, CSS transitions, and lightweight lightbox for BTS photos) layered cleanly over the `<canvas>`.

---

## 5. Content & Asset Pipeline (Zero-Database)
All portfolio content lives in version-controlled static files so adding new art requires no backend:

```text
/public
  /assets
    /models        # Draco-compressed .glb files (desk, clay trinkets, turntable)
    /artworks      # High-res .webp images (sketches, originals, origami)
    /bts           # Behind-the-scenes process photos
    /audio         # Short .ogg/.mp3 SFX (pencil, paper, clay) + Phase 2 tracks
/src
  /data
    artworks.json  # Single manifest defining id, title, category, type (2d/3d),
                   # assetPath, deskPosition, deskRotation, story, and btsImages[]
  /scene           # Three.js setup, lighting, camera controller, raycaster
  /audio           # Spatial sound manager & mute state
  /ui              # Margin note renderer, category switcher, BTS viewer