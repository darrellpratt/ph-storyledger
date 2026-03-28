# Architecture

## Scope

This foundation keeps the MVP frontend-only and local-first while establishing stable entities for the next tickets:

- `Customer`: account record with owner, lifecycle, default rate, and focus
- `WorkEntry`: dated work log with billable state, tags, and optional rate override
- `InvoiceSnapshot`: immutable billing checkpoint created from unbilled billable entries

## App Structure

- `src/App.tsx`: screen composition and workflow actions
- `src/domain/types.ts`: shared entity contracts
- `src/domain/forms.ts`: form defaults and input types
- `src/domain/sample-data.ts`: seeded demo state
- `src/domain/storage.ts`: browser persistence boundary
- `src/domain/selectors.ts`: derived views for billing, account summaries, and customer signals

## Product Rules

- Browser local storage is the only persistence layer in MVP v1.
- Invoice snapshots mark included entries as billed without mutating the snapshot itself.
- Growth signals stay deterministic and come from selectors, not UI components.
- The current entities are the migration boundary for any future backend.
