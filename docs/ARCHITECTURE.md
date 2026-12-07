# Architecture — civic.

## Stack
- **Frontend:** React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router v7
- **Validation & Contracts:** Zod (`src/schemas/`)
- **Localization:** `i18next` + `react-i18next` (`src/locales/en/`, `src/locales/hi/`)
- **Icons:** `lucide-react`
- **Testing:** Vitest, React Testing Library, jsdom

## Directory Structure
- `src/app/routes.ts`: Centralized route constants.
- `src/components/glass/`: Active Liquid Glass primitives (`GlassSurface`, `GlassButton`, `GlassIconButton`, `GlassSegmentedControl`, `GlassNavigation`, `GlassToolbar`, `GlassComposer`).
- `src/components/ui/`: Accessible standard UI controls (`Button`, `IconButton`, `FormField`, `TextInput`, `TextArea`, `Select`, `SearchField`, `StatusBadge`, `SectionHeading`, `Dialog`).
- `src/components/feedback/`: Solid-surface `Alert`, `LoadingSpinner`, `EmptyState`, `ErrorState`.
- `src/components/layout/`: `AppShell`, `DesktopNav`, `MobileNav`, `Footer`.
- `src/providers/`: `PreferencesProvider` (theme, material quality, reduced motion/transparency, locale persisted in `localStorage`) and `ErrorBoundary`.
- `src/schemas/`: Versioned Zod schemas and inferred TypeScript types.
- `src/services/`: Clean integration boundaries (`AIProvider`, `AuthProvider`, `ReportRepository`, `ResourceRepository`, `GrievanceService`, `ExtensionBridge`, `AnalyticsService`) returning honest Stage 1 unavailable states.
- `src/pages/`: Lazy-loaded secondary routes + eager `HomePage`.
- `extension/`: Manifest V3 extension scaffolding and portal adapter contracts.
