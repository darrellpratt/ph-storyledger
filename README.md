# Story Ledger

Story Ledger is a narrow MVP for field-service operators who need one place to:

- record daily work against customers and jobsites
- separate billable and non-billable activity
- produce invoice-ready summaries
- surface simple follow-up signals for repeat work, dormant customers, and account health

## Run locally

```bash
npm install
npm run dev
```

## Engineer workspace

Paperclip engineers should work from the canonical git checkout at
`/Users/darrell.pratt/src/github/darrellpratt/ph-storyledger`.

Do not use the managed project snapshot for ongoing engineering work when this
repo checkout is available, because the snapshot does not carry `.git` history.

## Product shape

The product is intentionally local-first for v1.

- Data persists in `localStorage`
- The app ships seeded sample data for remodeling, detailing, and maintenance work on first launch
- Customer records can be edited inline from the field account workspace
- Jobsite details and photo evidence metadata stay attached to each logged visit
- Billing summaries can be copied directly into an invoice or email draft
- Customer work history can be copied as a deterministic JSON brief for later AI or automation use
- The data model is structured so a backend can replace the storage layer later

See `docs/PRODUCT.md` for the MVP definition and scope constraints.
