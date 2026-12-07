# Feature Contract — Stage 1 & Future Boundaries

## Shared Data Contracts (`src/schemas/`)
All contracts are versioned (`CONTRACT_VERSION = '1.0.0'`):
- `ProblemCategory`: `education` | `health_awareness` | `public_safety` | `civic_issues` | `other`
- `UrgencyState`: `routine` | `time_sensitive` | `emergency` | `uncertain`
- `ProblemInput`, `ProblemAnalysis`, `ActionStep` (1-3 steps), `VerifiedResource`
- `GrievanceDraft`, `PortalMetadata`
- `GrievanceStatus`: `local_draft`, `ready_for_review`, `ready_for_handoff`, `official_portal_opened`, `partially_filled`, `awaiting_verification`, `user_reported_submission`, `officially_confirmed_submission`
- `ExtensionHandoff`, `ExtensionFillResult`, `UserPreferences`

## Service Boundaries (`src/services/`)
Stage 1 exports `stage1AIProvider`, `stage1AuthProvider`, `stage1ReportRepository`, `stage1ResourceRepository`, `stage1GrievanceService`, `stage1ExtensionBridge`, and `stage1AnalyticsService`. Each exposes `getAvailability()` returning `{ configured: false, stageNote }` and throws `IntegrationUnavailableError` for unconfigured operations so no fake production data is ever returned.
