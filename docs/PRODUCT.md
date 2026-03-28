# Product Definition

## Positioning

Story Ledger is a lightweight operating system for a solo operator or small business that wants to capture work as it happens, map that work to customers, and reuse the history for billing and growth follow-up.

## Primary User

- A solo consultant, freelancer, or small agency owner
- Works with 3 to 20 customers at a time
- Needs lightweight tracking more than heavyweight project management

## Narrow MVP

The first version does four things well:

1. Create and manage customer records.
2. Log daily work against a customer in under a minute.
3. Turn logged work into invoice-ready customer summaries.
4. Highlight simple relationship signals from recent work history.

## MVP Release Bar

The first shippable version is successful when a solo operator can:

- create a customer record with owner, lifecycle, rate, and focus
- update that customer record without leaving the main screen
- log both billable and non-billable work entries in a single form
- see unbilled work grouped by customer with hours and dollar totals
- copy invoice-ready summary text directly from the product
- view deterministic follow-up signals without any AI configuration

## Included Workflows

### 1. Customer Setup

Capture:

- customer name
- company or contact owner
- lifecycle stage
- default hourly rate
- notes about goals or next opportunity

### 2. Daily Work Logging

Capture:

- date
- customer
- short description
- duration
- billable or non-billable
- tags
- optional custom rate override

### 3. Billing Summary

Aggregate unbilled work by customer:

- total billable hours
- total amount
- line items suitable for invoice copy

### 4. Customer Story Loop

Use activity history to flag:

- high-engagement customers worth upsell follow-up
- customers going quiet who need remarketing or check-ins
- common work themes that could inform positioning and future offers

## Explicit Non-Goals

- Multi-user collaboration
- Authentication
- Payments or invoice sending
- Calendar sync
- Accounting integrations
- AI-generated insights beyond simple deterministic heuristics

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

That keeps migration simple once real usage shows which data deserves server ownership.
