# Security Requirements

1. **No Client-Side Secrets:** Never store Claude API keys or admin credentials in `VITE_*` environment variables or client-side bundles.
2. **Environment Hygiene:** `.env` and `.env*.local` are gitignored; only `.env.example` is committed.
3. **Privacy & Consent:** Sensitive grievance drafts are not persisted to cloud storage or auto-saved without user consent.
4. **No Restricted Admin Exposure:** `/admin` is a locked Stage 1 placeholder with zero privileged operations.
5. **Extension Permissions:** No `<all_urls>` host permissions. Extensions require explicit citizen approval (`citizenExplicitlyApproved: true`) and narrowly scoped portal URLs.
6. **Human-in-the-Loop:** Never bypass OTPs, CAPTCHAs, or anti-bot gates. Never auto-submit official government complaints.
7. **Clear Disclaimers:** Always state that `civic.` is an independent service, not an official government application, does not provide medical diagnoses, and does not dispatch emergency services.
