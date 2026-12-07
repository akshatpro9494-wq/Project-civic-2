# Google AI Studio Handoff — civic. (Stage 1 → Stage 2+)

> **CRITICAL INSTRUCTION FOR GOOGLE AI STUDIO:**
> Preserve this completed Stage 1 foundation. Do **not** regenerate the application from scratch. Build incrementally on the existing tokens, Liquid Glass primitives, Zod schemas, service interfaces, and route structure.

## 1. Project Purpose & Scope
`civic.` is an independent AI citizen assistance and grievance preparation platform (not an official government application). Citizens describe issues in natural language, receive three practical steps, discover verified public resources, and prepare citizen-approved grievance drafts for manual submission on official portals.

## 2. Approved Figma References
- Main design file: `https://www.figma.com/design/nqOaZTXsWfMQdHUbaASoX8`
- Board 1 (Main application): `https://www.figma.com/design/nqOaZTXsWfMQdHUbaASoX8?node-id=1-10`
- Board 2 (Supporting flows & Liquid Glass): `https://www.figma.com/design/nqOaZTXsWfMQdHUbaASoX8?node-id=2-49`
- Board 3 (Final UI & engineering handoff): `https://www.figma.com/design/nqOaZTXsWfMQdHUbaASoX8?node-id=4-68`

*Note:* Figma MCP was unavailable in Stage 1; verify exact frame details against the 32-frame Figma file when completing secondary screens in AI Studio.

## 3. Runtime, Package Manager & Scripts
- **Runtime:** Node.js `v26.13.1`
- **Package Manager:** `npm` (lockfile: `package-lock.json`)
- **Start Dev Server:** `npm run dev` (or `npm.cmd run dev` on restricted PowerShell)
- **Typecheck:** `npm run typecheck`
- **Lint:** `npm run lint`
- **Tests:** `npm run test`
- **Build:** `npm run build`

## 4. Installed Dependencies
- **Runtime:** `react`, `react-dom`, `react-router-dom`, `lucide-react`, `zod`, `i18next`, `react-i18next`, `motion`
- **Dev:** `typescript`, `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `prettier`

## 5. Existing Routes (`src/app/routes.ts`)
- `/` — `HomePage` (visually complete Stage 1)
- `/assistant` — `AssistantPage` (layout + honest unavailable state + local draft handoff)
- `/extensions` — `ExtensionsPage` (3 browser targets + unavailable download state)
- `/extensions/setup` — `ExtensionSetupPage` (installation instructions)
- `/settings` — `SettingsPage` (fully functional local theme, material quality, motion/transparency, language)
- Pending structural shells (`PendingRoutePage`): `/report`, `/report/review`, `/action-plan`, `/resources`, `/community`, `/my-reports`, `/how-it-works`, `/signin`, `/privacy`, `/admin` (restricted), `*` (404).

## 6. Implemented UI & Liquid Glass Components
- **Liquid Glass (`src/components/glass/`):** `GlassSurface`, `GlassButton`, `GlassIconButton`, `GlassSegmentedControl`, `GlassNavigation`, `GlassToolbar`, `GlassComposer`.
- **Standard UI (`src/components/ui/`):** `Button`, `IconButton`, `FormField`, `TextInput`, `TextArea`, `Select`, `SearchField`, `StatusBadge`, `SectionHeading`, `Dialog`.
- **Feedback (`src/components/feedback/`):** `Alert`, `LoadingSpinner`, `EmptyState`, `ErrorState`.
- **Layout (`src/components/layout/`):** `AppShell`, `DesktopNav`, `MobileNav`, `Footer`.

## 7. Design Tokens, Theme & Localization Architecture
- **Tokens:** `src/styles/tokens.css` & `src/styles/glass.css` implement light/dark themes, Inter + Noto Sans Devanagari typography, and 3 material quality modes (`enhanced`, `balanced`, `essential`).
- **Preferences:** `PreferencesProvider` (`src/providers/PreferencesProvider.tsx`) persists `UserPreferences` in `localStorage` (`civic.user_preferences.v1`) and syncs `data-theme`, `data-material-quality`, `data-reduced-motion`, `data-reduced-transparency`, and `lang` on `<html>`.
- **Localization:** `src/locales/i18n.ts` loads `en/common.json` and `hi/common.json`.

## 8. Shared Data Contracts & Integration Boundaries
- **Schemas (`src/schemas/`):** `ProblemCategory`, `UrgencyState`, `ProblemInput`, `ProblemAnalysis`, `ActionStep`, `VerifiedResource`, `GrievanceDraft`, `GrievanceStatus`, `PortalMetadata`, `ExtensionHandoff`, `ExtensionFillResult`, `UserPreferences`.
- **Services (`src/services/`):** `AIProvider`, `AuthProvider`, `ReportRepository`, `ResourceRepository`, `GrievanceService`, `ExtensionBridge`, `AnalyticsService`.

## 9. Completed vs. Incomplete Features & Known Limitations
- **Completed:** Foundation, tokens, Liquid Glass, responsive shell, Homepage, Settings, Assistant layout, Extension Center layout, English/Hindi Stage 1 UI, schemas, service interfaces, extension scaffolding.
- **Incomplete (Out of Stage 1 Scope):** Live Claude API, Firebase Auth & Firestore, verified resource registry, grievance drafting/portal resolution, live browser extension ZIPs & connection detection, community analytics, voice/TTS, PDF export, full 32-frame screen fidelity.
- **Known Limitations:** Figma MCP was unavailable in Stage 1; MP CM Helpline portal compatibility (`https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx`) is unverified.

## 10. Security Requirements
- Never place Claude API keys in `VITE_*` variables; run Claude behind a server-side endpoint (e.g., Cloud Run / Node.js).
- Never auto-save sensitive drafts without consent, never bypass OTP/CAPTCHA, never auto-submit official complaints, and never use `<all_urls>` in extension manifests.

## 11. Recommended Next Implementation Order in Google AI Studio
1. Complete all approved frontend screens (against the 32-frame Figma file).
2. Integrate Firebase Authentication and Firestore.
3. Implement secure server-side Claude API.
4. Implement classification and urgency detection.
5. Implement three-step solution generation.
6. Establish the verified resource registry.
7. Implement conversational grievance drafting.
8. Implement government jurisdiction resolution.
9. Build and validate government portal adapters.
10. Build Opera GX, Chrome and Edge extensions.
11. Implement real extension downloads and connection detection.
12. Complete Hindi and English localization.
13. Implement voice input and text-to-speech.
14. Implement report exports and community analytics.
15. Perform security, accessibility and performance hardening.
16. Prepare production deployment.
17. Perform live production verification.
