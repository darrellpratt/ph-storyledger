# CI/CD Foundation

This repository now has a baseline CI gate for pull requests and `main` pushes. The intended hosting path is Vercel because it gives branch previews, atomic static deploys, and one-click rollback with minimal setup for a Vite frontend.

## Local Verification

Use the same commands locally that CI runs:

```bash
nvm use
npm ci
npm run lint
npm run test -- --run
npm run build
```

## GitHub Actions Gate

Workflow: `.github/workflows/ci.yml`

Required steps:

- `npm ci`
- `npm run lint`
- `npm run test -- --run`
- `npm run build`

Recommended protected branch rule for `main`:

- block direct pushes
- require pull requests before merge
- require 1 approval
- require status check `Validate`
- require branches to be up to date before merge

## Preview Deploy Path

Recommended platform: Vercel

Setup:

1. Import the GitHub repository into Vercel.
2. Keep `main` as the production branch.
3. Let Vercel use `npm run build` and `dist` output. `vercel.json` is already included for that.
4. Enable GitHub deployment checks so every PR gets a preview URL in GitHub.
5. Treat preview review as required for user-facing changes before merging.

This keeps preview deploys outside GitHub Actions while still using the production build path.

## Production Release Flow

1. Merge a reviewed PR into `main` after `Validate` passes.
2. Let Vercel build from `main` and publish the static site.
3. Record the production deployment URL, commit SHA, and actor in the release ticket or PR comment.
4. If the deploy fails, stop the release and fix forward from a new PR.

## Rollback

Primary owner: DevOps Lead

1. Open the previous successful deployment in Vercel.
2. Promote or restore that deployment.
3. Confirm the restored site loads and the core smoke path works.
4. Link the rollback target commit and deployment URL in the incident or release thread.
5. Keep the offending commit out of production until a replacement PR is validated.

## Follow-Up Gaps

- Add a GitHub environment or deployment comment automation once Vercel is connected.
- Add broader app smoke coverage as product and QA tickets land.
- Add client-side error monitoring before wider beta traffic.
