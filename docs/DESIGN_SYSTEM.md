# Design System — Civic Fluid 1.0

## Aesthetic Direction
Combines editorial minimalism, confident typography, and interactive Liquid Glass navigation/controls with accessible public-service clarity.

## Semantic Tokens (`src/styles/tokens.css`)
- **Light Theme:** Primary `#111113`, Accent `#0066CC`, Canvas `#F5F5F7`, Surface `#FFFFFF`, Primary Text `#1D1D1F`, Secondary Text `#6E6E73`, Border `#D9DCE3`, Success `#248A3D`, Warning `#B45309`, Emergency `#C52232`.
- **Dark Theme:** Canvas `#080809`, Surface `#1C1C1E`, Elevated `#2C2C2E`, Primary Text `#F5F5F7`, Secondary Text `#A1A1AA`, Accent `#409CFF`, Border `#414147`.

## Typography
- `Inter` (English) + `Noto Sans Devanagari` (Hindi) with system fallbacks.

## Active Liquid Glass (`src/styles/glass.css`)
Three user-selectable material quality modes persisted locally:
1. **Enhanced:** Higher-quality blur (`24px`), richer saturation (`190%`), pointer-responsive local lighting.
2. **Balanced (Default):** Moderate blur (`14px`), simplified highlights, smooth everyday performance.
3. **Essential:** Opaque surfaces (`0px` blur), no optical distortion, minimal animation.

Respects `prefers-reduced-motion`, `prefers-reduced-transparency`, and manual settings toggles.
Liquid Glass is reserved for navigation, segmented controls, buttons, toolbars, and composers; long-form content, alerts, and forms use solid surfaces.
