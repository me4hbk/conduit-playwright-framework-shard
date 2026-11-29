# Sharding prerequisites and checkpoints

This maps the earlier checklist to implementation and operational responsibilities. A documented external responsibility is not claimed as an automated check.

| Readiness area | Implementation / checkpoint | Status and boundary |
|---|---|---|
| Independent tests | Fresh context per test; no ordered chains, serial suites or prerequisite test output | Implemented |
| Unique data | Run + shard + worker + retry + UUID; synthetic identities | Implemented |
| Account capacity | Unique pool; shard-aware offset; duplicate/capacity validation | Implemented |
| Authentication | Login per test, no common auth state; isolated-context and concurrent-login tests | Implemented for regular Conduit users |
| Cross-pipeline reservation | Repository concurrency group; separate pools/lease design documented | External coordination required for other repositories/local runs |
| Database isolation | No database connection or server data mutations in this login suite | Not applicable; add per-test namespaces/owned cleanup before DB tests |
| API/database readiness | UI/main bundle/public articles health; anonymous denial; account login | API implemented; no direct DB endpoint provided |
| Setup and teardown scope | Per-run prepare, per-runner preflight, worker accounts, test-owned cleanup | Implemented and documented |
| Application build consistency | SHA-256 of deployed UI main bundle compared on every shard | UI implemented; backend version/flags require an owned endpoint |
| Dependencies and runner consistency | Pinned npm packages + lockfile; Node pin; Ubuntu image; pinned browser revision | Implemented; GitHub runner image itself can receive updates |
| CPU/RAM and browser capacity | Preflight records host capacity and launches Chromium | Implemented snapshot; sustained monitoring is operational |
| Service capacity and API rate limits | Conservative defaults; bounded negative tests; simulated 429 behavior | Live capacity/threshold validation requires service-owner policy |
| Secrets | `.env` ignored; CI secret; no hardcoded supplied passwords or auth files | Implemented; reports still need access controls |
| Distribution | `fullyParallel: true`; matrix; explicit shard topology; no shared filesystem dependency | Implemented; runtime balance must be measured |
| CI continuity | `fail-fast: false`; bounded timeouts; unique run/attempt artifact names | Implemented |
| Merging | Blob reports → consolidated HTML, JSON, JUnit | Implemented |
| Missing/duplicate results | Full plan compared to every manifest and blob | Implemented; offline fault-path checks included |
| Quality gate | All upstream jobs pass, expected outcomes only, no flaky passes | Implemented |
| Failure evidence | Opt-in retained screenshot/video/trace; private short-lived artifacts | Implemented; off by default to reduce exposure |
| Cleanup | Context closure; ownership-scoped cleanup callbacks; no global reset | Implemented; no server cleanup required by delivered tests |
| Baseline and speedup | One-shard vs multi-shard runbook and per-shard metrics | Measurement required on actual CI runners |
| Environment outages | Bounded requests/timeouts; report collection after failure | Implemented |
| Cancel/retry recovery | Run-attempt evidence identity; complete-rerun guidance | Implemented; external leases need TTL if added |

## Before execution

- Install the pinned Node/dependencies/browser and verify network access to the UI, API and package/browser distributions.
- Configure sufficient working test accounts and reserve them for this run. Confirm that another workflow or local run does not share the pool concurrently.
- Run preflight; confirm the deployment is stable and runner resources are adequate.
- Obtain product policies before enabling lockout, registration password policy or server revocation tests.

## During execution

- Watch runner resource pressure, API/service latency and throttling in the service's monitoring tools.
- Investigate session interference and test data conflicts; do not mask them with retries.
- Keep every shard running after another fails and preserve reports without exposing authentication data.

## After execution

- Merge reports and require exact test coverage across all expected shards.
- Review failures, retries, declared skips and duration imbalance.
- Confirm cleanup of resources owned by any future mutation tests.
- Compare wall time, flakiness, resource usage and cost with the baseline before increasing concurrency.
