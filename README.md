# Conduit: shard-safe Playwright TypeScript framework

This project tests **https://conduit.bondaracademy.com**. The target was changed from SauceDemo at the user's request. It includes real login UI, functional, process, edge and limited security checks, two simulated client error scenarios, and three explicitly skipped policy scenarios.

## Quick start

Install Node.js **24.16.0** (or use `.nvmrc`), extract this project, then open a terminal in its folder:

```sh
npm ci
npm run setup:browser
```

On a Linux runner, use `npx playwright install --with-deps chromium` to install browser system dependencies too.

Copy `.env.example` to `.env`, then replace the placeholder account JSON with your existing Conduit accounts. No supplied passwords or populated authentication state are distributed in this project.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Bash:

```bash
cp .env.example .env
```

With the default **2 shards × 1 worker**, configure two distinct working accounts. Then run:

```sh
npm run typecheck
npm run test:framework
npm run test:sharded
npm run report
```

`test:sharded` runs preflight, creates a full-suite plan, executes both partitions, merges blobs and checks exact coverage. Local shard invocations run sequentially to limit load on the shared practice site. GitHub Actions runs partitions on separate runners, with at most two shard jobs running at once.

## Other commands

| Command | Purpose |
|---|---|
| `npm run preflight` | Check configuration, account capacity/login, UI/API health, deployed build hash and Chromium launch |
| `npm run plan` | Discover the complete test inventory without browser execution or credentials |
| `npm test` | Run the full suite on one machine; use the sharded command for audited distributed execution |
| `npm run test:smoke` | Run the smoke subset |
| `npm run test:ui` | Open Playwright's interactive UI |
| `npm run merge` | Merge downloaded blobs into HTML, JUnit and JSON |
| `npm run verify` | Validate the full plan against all shard manifests and blobs |
| `npm run test:framework` | Run offline tests for account allocation, unique data, cleanup and audit failure paths |

For a single CI-style shard, set `RUN_ID`, `SHARD_TOTAL`, `SHARD_INDEX`, `WORKERS` and `EXPECTED_APP_SHA256` consistently, then run `npx playwright test --shard=1/2` (adjust the indices). Use `WORKERS`, rather than `--workers`, so account reservations and runner settings agree. For filtered or browser-specific runs, create a matching full plan before auditing. The delivered workflow always plans and runs the complete Chromium suite.

## Configuration

| Variable | Default / meaning |
|---|---|
| `BASE_URL` | Conduit UI origin, HTTPS only |
| `API_URL` | `https://conduit-api.bondaracademy.com/api` |
| `ACCOUNT_POOL_JSON` | Required for authenticated tests/preflight; JSON array of `{ "email": "...", "password": "..." }` |
| `ACCOUNT_MODE` | `exclusive`; one account slot per shard/parallel worker |
| `SHARD_TOTAL` / `SHARD_INDEX` | `2` / `1`, 1-based; maximum 8 local shards |
| `WORKERS` | `1`; maximum 4 per process; CI offers 1 or 2 |
| `RUN_ID` | CI run and attempt, or a generated UUID for the local runner |
| `EXPECTED_APP_SHA256` | Optional initially; propagated from prepare preflight to every shard in CI |
| `CAPTURE_DIAGNOSTICS` | `false`; `true` enables traces, screenshots and videos retained on failure |
| `SOURCE_COMMIT` | Optional local source revision; CI records `GITHUB_SHA` |

Configuration errors never echo account values. `.env` JSON is single-quoted in the example so dotenv does not reinterpret backslashes. Avoid credentials in command arguments, committed files, test titles or report annotations.

## Project map

```text
.github/workflows/playwright.yml  prepare → shard matrix → merge and quality gate
src/config.ts                    validated environment and shard-aware account allocation
src/fixtures.ts                  worker account; fresh test browser context; unique test data
src/data.ts                      ownership-scoped cleanup stack and UUID data names
src/pages/                       LoginPage and SessionPage objects
src/reporters/audit-reporter.ts  per-shard manifest and full-suite plan
src/audit.ts                     exact-once coverage and result validation
scripts/                        preflight, planning, local shards, report audit
tests/                          real, simulated and unsupported login scenarios
checks/                         offline framework checks
docs/                           readiness, CI, behavior, isolation and verification notes
```

Start with [verified behavior and scope](docs/BEHAVIOR.md), [CI setup](docs/CI.md), [isolation design](docs/ISOLATION.md), the [readiness checklist](docs/READINESS.md), and [delivery verification](docs/VERIFICATION.md).

## What this framework establishes

Every test gets an empty browser context. Authentication is performed independently, with no persisted storage-state files. Account slots use **(shard − 1) × workers + parallelIndex**. Test identifiers also include run ID, retry and a UUID. The suite does not create accounts, publish articles, change profiles, favorite content or perform database cleanup.

The final gate fails on missing shards/blobs, missing or repeated tests, run/build/config mismatches, unexpected skips, failed results and flaky outcomes. Retry records remain part of one logical test and are not counted as duplicate test executions.

Report assets and assertion failures can expose private information even when a reporter masks common values. Diagnostics are off by default. Keep CI artifacts private; enabling diagnostics requires reviewing access and retention. There is no automatic universal trace redactor.

## Official references

- [Playwright sharding and blob merging](https://playwright.dev/docs/test-sharding)
- [Playwright authentication and isolated contexts](https://playwright.dev/docs/auth)
- [Playwright parallel execution](https://playwright.dev/docs/test-parallel)
- [GitHub Actions secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets)
- [Bondar Academy Conduit lesson repository](https://github.com/Bondar-Academy/playwright-conduit-lessons)

The application checks are functional regressions, not a penetration test or proof of server-side security. The public practice environment can change independently of this project.
