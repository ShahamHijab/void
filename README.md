# VOID — Digital Fashion Experience

A Next.js + React Three Fiber concept website for a fictional avant-garde fashion house.

## Stack

- Next.js App Router + TypeScript
- React Three Fiber, Three.js and Drei
- GSAP ScrollTrigger
- Lenis smooth scrolling
- Framer Motion
- CSS design system (no UI kit)

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Production build

```bash
npm run build
npm start
```

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import the repository into Vercel.
3. Keep the framework preset as Next.js.
4. Use `npm run build` as the build command and leave the output directory blank.
5. Deploy. No environment variables are required for this starter.

## Project structure

```text
src/
  app/                  App Router layout, page and global styles
  components/
    experience/         Three.js scenes and visual elements
    sections/           Homepage storytelling sections
    ui/                 Navigation, preloader and shared UI
  hooks/                Lenis and reduced-motion helpers
```

## Notes

- The 3D hero is generated procedurally in Three.js. It does not depend on a paid model or external GLB.
- The Material Lab switches between chrome, glass, satin and dark metal material presets.
- Collection and runway imagery use remote Unsplash source URLs as replaceable editorial placeholders. For a production portfolio, replace these with licensed campaign photography in `public/images` and update the image paths in `src/app/page.tsx`.
- The 3D scene is dynamically imported on the client to avoid server-side WebGL rendering.
- Reduced-motion preferences are respected by disabling smooth scrolling and reducing motion-heavy effects.
- Audio is intentionally omitted; do not autoplay sound on a portfolio website.
- The visual assets are starter artwork generated from procedural geometry and CSS. Create custom Blender assets for a more distinctive final result.
