# Daily OS release process

This runbook defines how to prepare, verify, publish, deploy, and recover a Daily OS release.

## Release identity

- Application version: Semantic Versioning, for example `1.0.0`
- Git tag: `v1.0.0`
- Release title: `Daily OS 1.0 — Stable Release`
- Storage schema: independently versioned (currently v9)

Do not increment the storage schema merely because the application release changes. A schema increment requires a real data-shape change and a migration with recovery and regression coverage.

## 1. Prepare

1. Start from a clean `main` branch.
2. Review [release-readiness-audit.md](release-readiness-audit.md) and resolve every launch blocker.
3. Confirm the source license and credits. Daily OS currently uses GNU AGPL-3.0-or-later; preserve the license notice and verify third-party dependency and asset licenses before release.
4. Update `package.json`, `package-lock.json`, `src/lib/app-info.ts`, About/Settings metadata, README, and changelog consistently.
5. Verify PWA manifest, icons, theme colors, install instructions, service-worker update behavior, and offline fallback.
6. Confirm export/import and recovery behavior on a clean browser profile.
7. Review known limitations and user-facing documentation.

## 2. Run the release gates

Use the same Node.js major version as CI (Node.js 22):

```bash
npm ci
npm audit --audit-level=moderate
npx playwright install --with-deps chromium
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
git diff --check
```

All gates must pass. Document intentional test skips and any remaining browser/device limitations. The CI workflow also runs for version tags matching `v*`.

## 3. Commit and tag

After verification, commit all release-preparation changes to `main`. Create an annotated tag pointing to that exact commit:

```bash
git tag -a v1.0.0 -m "Daily OS 1.0 — Stable Release"
```

Push the verified commit and tag only when the repository owner authorizes publication. Confirm the tag-triggered CI run completes successfully before publishing the release.

## 4. Publish GitHub Release

Pushing v1.0.0 starts the Publish GitHub Release workflow. It waits for that tag's CI run to succeed, then creates the GitHub Release from docs/releases/v1.0.0.md with title **Daily OS 1.0 — Stable Release**. The release notes include:

- Product positioning and local-first/privacy model
- Major user-facing capabilities
- Installation and backup/restore instructions
- Known limitations, especially browser-local data ownership and best-effort notifications
- Upgrade guidance: export a JSON backup before upgrading; schema migrations preserve a recovery copy when possible

Do not describe unverified features as guaranteed.

## 5. Deploy production

1. Deploy the exact tagged commit to the linked Vercel production project.
2. Wait for the deployment to reach READY.
3. Confirm the stable production URL returns HTTPS successfully.
4. Smoke-test Today, Routines, Data, About, Help, and Privacy.
5. Verify manifest JSON, all icon URLs, service-worker registration, cache-control headers, and offline fallback.
6. Test installability and offline startup/navigation in a clean browser profile.
7. Export a backup, import it into a clean profile, and verify the restored records.

## 6. Rollback

If the release causes a critical regression:

1. Identify the last known-good READY production deployment in Vercel.
2. Promote/redeploy that deployment to production.
3. Confirm the stable URL serves the restored version and repeat the critical smoke checks.
4. Record the failed release tag, affected deployment, rollback deployment, and user impact in the changelog or incident notes.
5. Do not clear browser storage or ask users to clear site data as a rollback step. The application rollback must not delete local user records.

## Release completion checklist

- [ ] Version and release status are consistent across app and repository metadata.
- [ ] Changelog and user documentation are current.
- [ ] Release gates pass locally and in GitHub Actions.
- [ ] Annotated tag points to the verified release commit.
- [ ] GitHub Release is published from the tag.
- [ ] Production deployment is READY and serves the tagged commit.
- [ ] HTTPS, PWA assets, install, offline behavior, and backup/restore are smoke-tested.
- [ ] Previous READY deployment is retained as rollback target.
