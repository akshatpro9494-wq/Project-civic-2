# civic. Companion Browser Extensions (Stage 1 Scaffolding)

> **Stage 1 Status:** Architecture scaffolding only. No functional extension packages or ZIP downloads exist yet.

## Planned Build Targets (Manifest V3)
1. **Opera GX** (`opera_gx`) — Chromium MV3 target
2. **Google Chrome** (`chrome`) — Chromium MV3 target
3. **Microsoft Edge** (`edge`) — Chromium MV3 target

## Security & Citizen Control Rules
- **No `<all_urls>` permissions:** Host permissions must be narrowly scoped to explicitly supported official portals.
- **Explicit citizen approval required:** No fields are filled without a citizen-approved `ExtensionHandoff` payload.
- **No OTP or CAPTCHA bypass:** Extensions must never attempt to read, solve, or bypass OTPs, CAPTCHAs, or anti-bot gates.
- **Manual submission only:** The citizen reviews all filled fields and submits the official complaint manually.

## Documented Future Portal Adapter
- **Adapter ID:** `mp_cm_helpline`
- **Target Portal:** Madhya Pradesh CM Helpline (`https://cmhelpline.mp.gov.in/Public/OnlineComplaint.aspx`)
- **Live Compatibility:** **Unverified** (requires live DOM inspection and user-approved testing in Google AI Studio / Stage 2+).
