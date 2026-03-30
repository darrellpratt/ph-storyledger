# Story Ledger Board Storyboards

Date: 2026-03-29
Source task: [PRA-23](/PRA/issues/PRA-23)
Related parent: [PRA-22](/PRA/issues/PRA-22)

## Purpose

This storyboard set is for board review, not implementation spec. It shows the current Story Ledger MVP as a field-service operator experiences it: capture the account, log the work, turn that history into billing, then reuse the record to drive the next customer conversation.

## Scenario

Primary operator: solo field-service owner

Featured accounts from the shipped sample data:

- Maple Street Kitchen: active kitchen repaint nearing final walkthrough
- River Run Auto Spa: active recurring detail account with upsell potential
- Oakridge Property Mgmt: at-risk vacancy-turn account that needs reactivation

## Scene 1: Dashboard lands the product story fast

### Beginning

The operator opens Story Ledger and immediately sees the product promise: "Track the job. Bill the job. Reuse the history to win the next one."

Four headline metrics summarize business health in seconds:

- active customers
- tracked labor hours
- unbilled pipeline
- follow-up signals

### Middle

The first scan answers three practical questions without drilling in:

- What did I work on recently?
- What can I bill now?
- Which customer needs a follow-up before revenue stalls?

The dashboard makes Story Ledger feel like an operating console, not a generic CRM or project tracker.

### End

The operator knows where to act next:

- create or refine a customer record
- log today's field work
- clear the billing queue
- chase a follow-up signal

Board takeaway: the landing state communicates account health and next actions at a glance.

## Scene 2: Customer setup preserves field context

### Beginning

A new customer record is created from the left-hand customer panel. The form captures the minimum context needed to remember the job later:

- customer name and primary contact
- primary jobsite and address
- lifecycle stage
- default hourly rate
- current scope
- access and site notes

### Middle

The interaction is intentionally practical. The operator can anchor the record to a real place and a real operating constraint, such as "Garage keypad on side door" or "Protect oak floors before spraying."

This turns the customer record into field memory, not just contact storage.

### End

Once saved, the customer appears in the live account list with stage, default rate, and logged-entry count visible. The record is ready to support both the next visit and later billing.

Board takeaway: Story Ledger stores the jobsite context that lightweight operators usually lose in texts, notes apps, or memory.

## Scene 3: Daily logging captures proof in under a minute

### Beginning

From the daily logging panel, the operator records a fresh work item against an existing customer. The form is built around what happened on site, not around project-management ceremony.

### Middle

The operator enters:

- date and minutes worked
- work summary
- jobsite and site status
- scope completed
- rate or default rate
- tags
- next step
- photo-proof notes

The Maple Street Kitchen example shows the intended quality bar: cabinet finish work, protected floors, site left ready for walkthrough, and a clear next visit already captured.

### End

The new entry immediately strengthens three downstream outputs:

- the billing queue
- the customer story summary
- the AI-ready structured brief

Board takeaway: one fast logging action compounds into proof, billing, and follow-up readiness.

## Scene 4: Billing queue converts history into invoice-ready output

### Beginning

The operator moves to the billing queue and sees unbilled work grouped by customer instead of buried in a timesheet list.

### Middle

For each customer, Story Ledger shows:

- open entries
- total hours
- total dollar amount
- copy-ready invoice summary text

This is where logged field history becomes revenue. Maple Street Kitchen and River Run Auto Spa both read as billable work the operator can lift directly into an invoice or email draft.

### End

When the operator creates a billing snapshot, the app marks those entries as billed while preserving a deterministic record of what was included.

Board takeaway: the MVP closes the loop from field logging to usable invoice copy without requiring accounting integrations.

## Scene 5: Customer momentum and AI-ready export turn history into the next job

### Beginning

The operator opens the customer workspace to review the recent account story. This combines record editing, account insight, proof points, and recent visit history in one place.

### Middle

The app interprets activity into deterministic momentum states:

- expand: recent active work with repeat-job potential
- recover: dormant or at-risk account needing reactivation
- steady: usable history with no urgent signal yet

The sample data demonstrates both sides of the value:

- River Run Auto Spa shows repeat-work and upsell potential
- Oakridge Property Mgmt shows an at-risk account that needs a check-in tied to real prior work

The same panel also exposes a structured JSON brief for future backend automation or AI workflows without requiring live AI in the MVP.

### End

The operator leaves with a concrete next move:

- propose a follow-on job
- send a reactivation message
- hand off a structured account brief to later automation

Board takeaway: Story Ledger does not stop at recordkeeping. It turns work history into repeat-revenue prompts and machine-readable account context.

## Narrative Arc For The Board

Beginning: the operator sees account health and knows where to act.

Middle: each visit is captured with enough field detail to support proof and billing.

End: that same history becomes invoice output, follow-up prompts, and AI-ready structured context.

## What To Emphasize In The Board Review

- Story Ledger is narrow by design: one operator, local-first, deterministic outputs
- The product value is operational compression: one record powers field memory, billing, and follow-up
- The strongest product proof is that the same work log feeds three outcomes without extra data entry
- The MVP already shows an upgrade path to backend sync, photo storage, and AI workflows without changing the core entities
