# Beta Acceptance Checklist

Date: 2026-03-29
Project: beta release
Source plan: `plans/2026-03-29T1218-beta-release-plan.md`

## Recommendation

Story Ledger is close to board-visible beta, but product acceptance should stay conditional until engineering closes two field-capture gaps:

- customer setup should require primary jobsite context before record creation
- work logging should require site status, next step, and at least one photo-proof note if those fields are part of the beta bar

Once those validations are aligned with the current product definition and the build remains green, the MVP is ready for focused beta testing inside the stated local-first boundary.

## Acceptance Checklist

### 1. Positioning and audience

- [x] In-app headline and docs consistently target field-service operators rather than generic project tracking
- [x] Example data covers realistic field-service scenarios: remodel, auto detail, vacancy-turn work
- [x] MVP scope stays local-first and deterministic with no live AI or backend dependency

### 2. Customer record

- [x] Customer records capture name, primary contact, lifecycle stage, default rate, current scope, and access notes
- [x] Customer records can be edited inline from the field account workspace
- [ ] Customer creation enforces jobsite context at creation time
  Current form allows empty `siteName` and `siteAddress`, which weakens the field-service promise

### 3. Daily work logging

- [x] Logging flow captures date, customer, work summary, duration, billable state, rate, tags, and jobsite
- [x] Logging supports both billable and non-billable work in one flow
- [x] Log entry returns directly into the customer workspace and recent activity views
- [ ] Logging enforces the full beta record of site status, next step, and photo evidence metadata
  These inputs are currently optional, so operators can create incomplete field records that weaken follow-up and proof

### 4. Billing workflow

- [x] Unbilled work is grouped by customer
- [x] Hours and dollar totals are deterministic
- [x] Invoice summary copy is ready for reuse outside the product
- [x] Billing snapshot marks included entries as billed and preserves deterministic history

### 5. Follow-up loop

- [x] Customer signals are derived from deterministic work history only
- [x] Service report copy is grounded in recent work window, proof points, and next action
- [x] Signals support both repeat-booking and dormant-account recovery scenarios

### 6. AI-ready export

- [x] AI-ready brief exports deterministic JSON only
- [x] Export includes customer, jobsite, momentum, billing, and recent-entry context
- [x] Export does not introduce live model calls or prompt/runtime dependencies

### 7. Release readiness

- [x] `npm run build` passes in the canonical checkout on 2026-03-29
- [x] Docs and UI reflect the local-first MVP boundary
- [ ] Engineering should align validation rules with the stated beta acceptance bar before board-visible testing

## Product Notes For Engineering

- If jobsite context is truly optional, update `docs/PRODUCT.md` and the beta bar so the promise matches shipped behavior.
- If the beta bar is correct, tighten form validation so the app consistently collects the field record operators need for billing, proof, and follow-up.
- Keep the next pass inside MVP scope. This does not require backend, auth, or live AI work.
