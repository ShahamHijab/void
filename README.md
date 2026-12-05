# VOID — Form Beyond Form (v3 rebuild)

Next.js 15 · React 19 · React Three Fiber · three.js · Lenis. No GSAP, no Framer Motion, no stock photos — every visual is generated in code.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

## What changed from v2
| You asked for | What's there now |
|---|---|
| **Custom 3D mannequin** | A sculpted, skinned fashion mannequin: one continuous body (no ball joints) on an 11-bone skeleton, with a contrapposto idle, breathing, a head that follows the cursor and a runway walk cycle driven by distance travelled. Baked offline from a signed-distance model (see *Models & baking*). |
| **Liquid chrome + sculptural fabric** | One custom vertex shader (`shaders.ts`) injected into `MeshPhysicalMaterial`: world-space simplex-noise flow, radial fold waves on the gown, and a cursor-driven ripple, with normals recomputed analytically so the chrome keeps crisp reflections while it moves. Lighting is a procedural studio (Lightformers) so chrome always has something to mirror — no HDR downloads. The gown is a parametric asymmetric mermaid silhouette with a sweeping train and stacked chrome neck rings. |
| **Interactive material transformations** | Material Lab: MERCURY (liquid chrome, thin-film iridescence), SATIN (sheen), GLASS (transmission), OBSIDIAN, AURUM (molten gold). Every PBR channel *animates* between presets rather than swapping. Plus a Fluidity slider, drag/slider/arrow-key rotation, Full/Bodice/Hem camera moves, and cursor-disturbed surfaces. The hero re-casts itself in all five materials on a loop (with a pause button). |
| **Cinematic runway** | A pinned, scroll-scrubbed film (`RunwayScene.tsx`): three models in three lanes, hard-cut shots (wide dolly → side tracking → orbiting macro → finale pull-back), spotlights with light cones, mirror floor, backstage portal, flashing audience cameras, letterbox bars, REC/timecode HUD and a flash on every cut. |
| **Responsive + accessible alternatives** | See below. |

## Models & baking (v4)
Earlier versions generated garments from hand-written maths, which could not guarantee fit. Now the body is sculpted as one smooth solid and **every garment is a surface offset from that body**, so clothes follow it exactly (loose pieces like the abaya and skirts are the union of the body offset and a hand-shaped volume, so they can never sink into it). Everything is skinned to one skeleton so sleeves, trousers and skirts bend with the body.

- Baked assets: `public/models/{shared,gown,abaya,patchwork,tunic}.json/.bin` (≈ 8 MB total, skinned triangle meshes + UVs). `shared` holds the body, hijab and shoes.
- Runtime: `components/three/rigAssets.ts` (loader + skeleton) and `components/three/Mannequin.tsx` (pose + materials).
- To change a proportion or garment, edit `tools/bake/core.py` / `garments.py`, then run `tools/bake/bake_all.sh` (Python: numpy, scipy, scikit-image, opencv). It writes preview renders of every garment so you can inspect fit before shipping.
- Prints stay as textures in `public/textures/`; the baker only provides UVs (front-centre at u = .5).

## The three designs (v3.5)
Looks 001–003 are built from your sketches and studio photos (`public/looks/`) and appear in the Collection, the Material Lab (**Garment** → *Look 001/002/003*, finish **As designed**), and on the three runway mannequins. The wire-collar dress had no sketch, so it is not included.

| Look | What is modelled |
|---|---|
| 001 Open abaya | floor-length open coat with chevron print yoke, wide kimono sleeves, panelled skirt with sequin seam lines, cream hijab |
| 002 Patchwork maxi | cropped shirt with printed placket panels and zig-zag sleeves, high-waisted skirt with a diagonal star-lattice patch |
| 003 Asymmetric tunic | wrap tunic cropped at the waist with sharp hem points and blue piping, dark star-lattice shoulders, flared pointed sleeves, wide-leg trousers |

- Garment shapes: `tools/bake/garments.py` (one builder per look). Fabrics: `components/three/fabrics.ts`.
- Fabric prints are **procedural look-alikes** in `public/textures/` (PNG, 512–1024 px). To use your real fabric, replace a PNG with a scan/crop of the same name (keep it tileable; front-centre is the middle of the image for closed garments).
- Titles/copy for the looks live in `src/lib/presets.ts` (`LOOKS`) — they are working titles, rename freely.
- Choosing any liquid finish turns the same garment into chrome, glass, gold, etc.

## Accessibility & fallbacks
- **Accessible mode** (header toggle, remembered): no WebGL, no motion. The 3D scenes are replaced by your sketches (or, for the concept gown, an SVG mannequin built from the same shape maths), so the Lab and runway stay usable.
- **`prefers-reduced-motion`**: smooth scrolling, intro, marquee, shader time and camera motion all stop; the scroll-scrubbed runway becomes a still frame with Look 001/002/003/Ensemble buttons.
- **No WebGL / scene crash**: auto-falls back to the SVG figure (error boundary in `SceneFrame.tsx`).
- Skip links (page + runway), a text version of every look ("Look notes"), real headings/landmarks, `aria-live` for material descriptions, radio-group keyboard behaviour on the material picker, keyboard rotation (←/→), range-slider alternatives for drag, 44px+ touch targets, visible focus rings, ≥16px inputs, pause control for the auto-cycling hero (WCAG 2.2.2), forced-colors support.
- Performance: canvases mount lazily when near the viewport and stop rendering when off-screen; phones / ≤4-core / ≤4 GB devices get a lighter scene (lower DPR, no planar reflections, fewer blobs, lower mesh density).

## Tuning cheat-sheet
- Look of each material: `src/lib/presets.ts`
- Gown / mannequin proportions (shoulders live in TORSO_KEYS): `src/components/three/shape.ts`
- Liquid motion strength: `flow` / `fold` per preset, or `VERT_DECL` in `shaders.ts`
- Runway timing, lanes and camera: top of `RunwayScene.tsx` and `timeline.ts`
- Runway scroll length: `.runway--pinned { height: 560vh }` in `globals.css`

## Notes
- The invitation form is a demo: it validates the address but sends/stores nothing.
- Fonts (Syne, Instrument Serif, Manrope, DM Mono) load from Google Fonts with system fallbacks.
