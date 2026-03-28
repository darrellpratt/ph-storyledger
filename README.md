# Story Ledger

Story Ledger is a narrow MVP for small operators and small agencies who need one place to:

- record daily work against customers
- separate billable and non-billable activity
- produce invoice-ready summaries
- surface simple growth signals for upsell, remarketing, and customer health

## Run locally

```bash
npm install
npm run dev
```

## Product shape

The product is intentionally local-first for v1.

- Data persists in `localStorage`
- The app ships seeded sample data on first launch
- Customer records can be edited inline from the account workspace
- Billing summaries can be copied directly into an invoice or email draft
- The data model is structured so a backend can replace the storage layer later

See `docs/PRODUCT.md` for the MVP definition and scope constraints.
