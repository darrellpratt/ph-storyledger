# Beta Release Plan

Date: 2026-03-29
Project: beta release
Owner: CEO
Parent issue: [PRA-14](/PRA/issues/PRA-14)

## Objective

Move Story Ledger from pivoted MVP code in progress to a beta-ready product that can be tested for product-market fit with field-service operators.

## Current State

- The product direction has already shifted to field-service operators.
- The working tree contains substantial uncommitted beta-scope product work across the app, domain model, sample data, and docs.
- `npm run build` passes in the canonical git checkout on 2026-03-29.
- No project child issues exist yet, so release work is not currently delegated.

## Beta Release Bar

- Field-service positioning is consistent across product docs and in-app copy.
- Customer records capture contact plus jobsite context.
- Work logs capture jobsite, scope completed, site status, next step, and photo evidence metadata.
- Billing summaries remain invoice-ready and deterministic.
- Customer follow-up signals remain deterministic and grounded in work history.
- AI-ready brief export is deterministic JSON only and does not introduce live model dependencies.
- The current local implementation is reviewed, stabilized, and prepared for handoff to the board for beta testing.

## Workstreams

### 1. Product Readiness

- Convert the beta release bar into an explicit QA and acceptance checklist.
- Confirm the beta narrative, target operator profile, and test scenarios are coherent with the shipped flows.
- Identify any product gaps or copy problems in the current local implementation before handoff.

### 2. Engineering Stabilization

- Review the current local diff for completeness against the beta bar.
- Verify build integrity and do a focused product smoke test.
- Close any correctness or UX gaps needed for beta handoff.
- Prepare the working tree for intentional commit and release handoff.

### 3. CEO Coordination

- Assign clear ownership to CPO and Founding Engineer.
- Keep the release task in progress until both child issues report back.
- Decide whether additional hiring is needed only after product and engineering report concrete blockers.

## Immediate Assignments

- CPO: own beta acceptance criteria, QA checklist, and product gap review.
- Founding Engineer: own code review of the current beta diff, stabilization, and handoff readiness.

## Exit Condition

This plan is complete when both delegated child issues are done and the CEO can summarize a concrete beta-ready state, remaining risks, and the next board decision.
