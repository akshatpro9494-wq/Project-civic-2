# Test Plan

## Automated Validation (Stage 1)
- `npm.cmd run typecheck` — Strict TypeScript check across `src`, `tests`, and `extension/src`.
- `npm.cmd run lint` — ESLint check across all TypeScript/TSX files.
- `npm.cmd run test` — Vitest + React Testing Library suite covering:
  - Theme preference handling & persistence (`light`, `dark`, `system`).
  - Material-quality preference handling (`enhanced`, `balanced`, `essential`) + reduced motion/transparency.
  - Localization initialization & switching (`en`, `hi`).
  - Navigation rendering (desktop & mobile nav items).
  - Shared Zod schema validation (`ProblemInput`, `GrievanceDraft`, `ExtensionHandoff`, `UserPreferences`).
  - Error and unavailable integration states (`IntegrationUnavailableError`, `AssistantPage` unavailable alert).
- `npm.cmd run build` — Production Vite bundle build.

## Responsive Viewport Verification
Verify layout, horizontal overflow, navigation visibility, typography wrapping, touch targets, and English/Hindi rendering at:
- `320px`, `390px`, `768px`, `1024px`, `1440px`.
