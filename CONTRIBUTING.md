# Contributing to Daily OS

Thank you for considering a contribution.

## Before making changes

- Check existing issues and pull requests to avoid duplicate work.
- For substantial changes, open an issue first to discuss scope and compatibility.
- Keep Daily OS local-first. Do not introduce accounts, cloud storage, analytics, or external runtime dependencies without an explicit product decision.
- Preserve historical task snapshots and the independent browser data-schema migration contract.

## Development setup

Requirements: Node.js 22 and npm 10 or newer.

```bash
git clone https://github.com/ItsPinion/daily-routine-tracker.git
cd daily-routine-tracker
npm ci
npm run dev
```

## Quality checks

Before opening a pull request, run the relevant checks. For a full change, run:

```bash
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run test:pwa
git diff --check
```

The GitHub Actions workflow runs these release gates on pushes to `main`, pull requests targeting `main`, and version tags.

## Pull requests

- Keep changes focused and explain the user-facing behavior.
- Include tests for new domain behavior and regressions.
- Update documentation when behavior, backup formats, privacy, or release operations change.
- Include screenshots for meaningful UI changes when practical.
- Call out data-schema changes and migrations explicitly.
- Do not include real personal data in fixtures, screenshots, or test output.

## Reporting issues

Use [GitHub Issues](https://github.com/ItsPinion/daily-routine-tracker/issues) for reproducible bugs and feature requests. Do not post security vulnerabilities as public issues; follow [SECURITY.md](SECURITY.md).
