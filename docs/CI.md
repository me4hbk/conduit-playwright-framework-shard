# GitHub Actions setup and operation

## Configure

1. Put the extracted project at the root of a GitHub repository, including `.github` and `package-lock.json`.
2. Create the Actions secret **CONDUIT_ACCOUNT_POOL_JSON**, containing the same JSON account array as the local variable. The default topology requires two verified existing accounts.
3. Push to `main`, open a same-repository pull request, or dispatch **Conduit shard-safe tests** manually. Fork PRs run only offline/static checks because their code must not receive live credentials.
4. Download `consolidated-report-<run>-<attempt>` from the Actions run to view HTML, JUnit, JSON and `shard-metrics.json`. Keep account-related reports private.

No workflow has been uploaded or dispatched as part of this delivery. This file provides a ready-to-commit workflow, not evidence of a successful GitHub-hosted run.

## Pipeline

```text
framework-checks (typecheck + offline tests)
     ↓
prepare (capacity/config/health/account/build/browser preflight + full test plan)
     ↓
shards [1..N], fail-fast=false, max-parallel=2
     ↓
merge-and-gate (blob merge + exact coverage audit + upstream job gate)
```

All jobs install from the same lockfile with `npm ci`, use the same Node version and source revision, and install the Chromium revision associated with the pinned Playwright package. Dependencies and first-party Actions have update proposals configured through Dependabot. Major Action tags are reviewable defaults; pin organization-approved commit SHAs if your supply-chain policy requires them.

The prepare job hashes the actual deployed main JavaScript. Every shard repeats the check using that expected hash. This detects a UI bundle deployment change; it cannot prove all backend services or feature flags are unchanged. For an owned application, also supply a deployment/build endpoint and validate its backend revision/configuration.

## Quality gates

- Every expected shard produces a manifest and uniquely named blob.
- Manifests match the full plan's run/attempt, source commit, UI hash, worker count and shard total.
- Every logical test appears exactly once across all shards; retry attempts do not inflate coverage.
- Only the three reviewed policy scenarios in `src/unsupported.ts`, declared skipped in the full plan, may be skipped. Other static skips fail too.
- Failed, timed-out, interrupted, flaky and unexecuted tests fail the gate. CI also enables Playwright's `forbidOnly` and `failOnFlakyTests`.
- Upstream preparation or matrix failures keep the final job red, even if a partial merged report can be generated.
- Merge/upload steps use `!cancelled()` so test failure does not suppress evidence collection. Cancellation may leave incomplete artifacts and cannot be reported as a successful full run.

The merge job does not require credentials. `.env`, authentication state, raw request bodies and the whole workspace are not uploaded. With diagnostics off, blobs still contain test metadata and failures; treat all artifacts as potentially sensitive. Enable failure screenshots/video/traces only after approving artifact access and retention. GitHub log masking is not a trace scrubber.

## Capacity and scaling

Start with **2 shards, 1 worker, max-parallel 2**. Workflow dispatch supports 1–4 shards and 1–2 workers. For a larger topology, increase the account pool first. Changing `WORKERS` without matching account reservations fails validation.

Configured slots = shards × workers. Actual concurrent workers = min(shards, max-parallel) × workers, subject to runner availability. Local audited runs execute shards sequentially; measure CI timings before claiming a speedup.

Preflight records CPU, total/free RAM, browser version and account capacity, and warns if workers exceed available CPU parallelism. It does not load-test the shared service or prove rate-limit headroom. For owned services, monitor CPU/RAM, browser-session quotas, DB connections, API 429s and response latency through your monitoring platform.

## Benchmark and troubleshoot

Compare 1 shard × 1 worker with 2 shards × 1 worker on the same revision and deployment. Record end-to-end wall time including queue/setup/install/merge, per-shard duration, duration ratio, retries, failures, CPU/RAM, service response times and runner cost. `shard-metrics.json` provides durations, execution counts and retry counts; external monitoring supplies service and infrastructure metrics. No speedup or cost baseline is fabricated in this package.

| Symptom | Action |
|---|---|
| Missing account/config | Configure the secret; do not skip authenticated tests to make CI green |
| Pool too small | Add unique accounts or reduce shards/workers |
| Different deployed hash | Wait for deployment to settle and rerun the entire workflow |
| Missing shard/blob | Inspect runner failure/cancellation/artifact upload; rerun a complete workflow |
| Generic login failures | Check the accounts manually; do not print the JSON pool or token |
| Test fails only under parallel load | Reduce concurrency and investigate server-side state, throttling and runner pressure |
| Flaky pass on retry | CI remains red; investigate the first failure |
| High duration ratio | Inspect slow test durations, setup work and service latency; equal test counts do not guarantee equal runtime |

Prefer a complete workflow rerun after failures. Partial job reruns can mix run-attempt identity and artifacts; the audit intentionally rejects inconsistent evidence.
