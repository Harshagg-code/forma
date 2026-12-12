# FORMA — Standing Rules

- Read docs/brief.md and docs/build-prompt.md before any work. The build prompt is the spec; docs/context1.md is the script it comes from; docs/ref-board-1.jpeg and ref-board-2.jpeg are the look references.
- Work in small stages. Only do the stage I ask for, then stop and summarise.
- Stack: React, Vite, Three.js, React Three Fiber, Drei, plain CSS. No other dependencies unless essential, and ask first.
- Vite config must use `base: './'`. All fonts, models and audio are bundled locally. No remote assets or CDNs.
- Keep a small number of logical files: src/state, src/scenes, src/environments, src/products, src/face, src/avatars, src/ui, src/content. No extra abstraction.
- City (scenes 01, 02, 08) is at night: charcoal sky, pale moon, lit tower windows, glowing billboards, amber street lamps and accents, no blue neon. Scene 08 is cooler and desaturated.
- Performance: dpr capped at 1.5, few dynamic lights, no heavy post-processing.
- After each stage, run `npm run build` and fix any errors before stopping.
