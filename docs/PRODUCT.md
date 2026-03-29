# Product Definition

## Positioning

Story Ledger is a lightweight operating system for a solo operator or small field-service team that wants to capture work as it happens, map that work to customers and jobsites, and reuse the history for billing and repeat-work follow-up.

## Primary User

- A remodeler, detailer, pressure washer, handyman, landscaper, or similar owner-operator
- Works across 3 to 20 active customers or service stops at a time
- Needs lightweight field logging more than heavyweight project management

## Narrow MVP

The first version does four things well:

1. Create and manage customer records with enough context to remember the property, site, or scope.
2. Log daily work against a customer in under a minute from the truck, trailer, or office.
3. Turn logged work into invoice-ready customer summaries.
4. Highlight simple relationship signals from recent work history.
5. Export deterministic AI-ready job briefs from the same work history.

## MVP Release Bar

The first shippable version is successful when a field-service operator can:

- create a customer record with contact, lifecycle, rate, and current scope
- update that customer record without leaving the main screen
- log both billable and non-billable work entries in a single form
- see unbilled work grouped by customer with hours and dollar totals
- copy invoice-ready summary text directly from the product
- copy a structured customer/job brief suitable for later AI summarization or story generation
- view deterministic follow-up signals without any AI configuration

## Included Workflows

### 1. Customer Setup

Capture:

- customer name
- contact or property owner
- lifecycle stage
- default hourly rate
- notes about current scope, site conditions, or next opportunity

### 2. Daily Work Logging

Capture:

- date
- customer
- jobsite
- short description of the completed work
- scope completed
- site status / leave-behind condition
- duration
- billable or non-billable
- tags for service type, site condition, or crew task
- lightweight photo evidence metadata
- optional custom rate override

### 3. Billing Summary

Aggregate unbilled work by customer:

- total billable hours
- total amount
- line items suitable for invoice copy

### 4. Customer Story Loop

Use activity history to flag:

- active customers worth a maintenance plan, add-on service, or repeat booking
- customers going quiet who need a check-in, seasonal reminder, or reactivation call
- common work themes that could inform service packaging and future offers

### 5. AI-Ready Brief Export

Export a structured payload per customer with:

- customer and jobsite context
- reporting window and account momentum
- billing pipeline totals
- recent work entries with scope, site status, next steps, tags, and photo-proof notes

## Explicit Non-Goals

- Multi-user collaboration
- Authentication
- Payments or invoice sending
- Calendar sync
- Accounting integrations
- Live AI calls, prompt orchestration, or generated content beyond deterministic exports

## Product Decisions

- Frontend-only single-page app
- Local persistence for immediate usability
- Opinionated defaults instead of configurable workflows
- Dashboard focuses on action signals, not generic analytics
- Customer editing is inline, not hidden behind a settings workflow
- Billing output must be reusable outside the product with one copy action

## Upgrade Path

The first backend should preserve the current entities:

- customers
- work entries
- invoice snapshots

The first AI/backend expansion should add:

- server-side storage and sync for customer/job history
- file-backed photo uploads instead of metadata-only proof notes
- queued summarization/story-generation jobs fed from the exported structured brief
- CRM/email delivery workflows for the generated outputs

That keeps migration simple once real usage shows which data deserves server ownership.

## Shipping Boundary

Implemented now:

- deterministic invoice summary text
- deterministic customer service report text
- deterministic JSON export for AI-ready job/account context
- all reporting derived directly from local persisted work history

Not implemented yet:

- backend persistence or multi-device sync
- actual AI inference, prompt management, or narrative generation
- attachment storage or image analysis
- outbound delivery into invoicing, CRM, or marketing systems
