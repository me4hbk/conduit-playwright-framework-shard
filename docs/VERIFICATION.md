# Delivery verification

Verification is recorded for 29 November 2026 (Asia/Calcutta). This file is updated with actual automated run outcomes before packaging.

## Browser verification

The selected in-app browser was used against the real sites. SauceDemo credentials were rejected; its displayed public demo account worked. After the target changed, both existing Conduit accounts were verified, including the first password's trailing-backslash ambiguity. Login, logout, anonymous settings redirection, disabled empty form and malformed email rejection were observed. No profiles or articles were changed.

## Framework checks

TypeScript compilation and **12 offline framework checks passed**. Those checks include missing shards/blobs, duplicate tests, stale deployment/run identity, unexpected dynamic and static skips, flaky results, account allocation, unique data and cleanup failure handling. Both workflow/configuration YAML files parsed successfully, and basic workflow structure was checked.

## Live automated and shard validation

The final full run completed successfully with **Node.js 24.16.0**, **Playwright 1.65.1** and **Chromium 159.0.8154.6**, on Windows. The two existing accounts were passed only through the running process environment.

| Check | Result |
|---|---|
| Full discovered inventory | 35 scenarios |
| Real application/UI scenarios | 30 passed |
| Simulated HTTP failure scenarios | 2 passed |
| Unsupported policy scenarios | 3 explicitly skipped |
| Failures / retries / flaky tests | 0 / 0 / 0 |
| Shard 1 | 16 executed, 75.42 seconds |
| Shard 2 | 16 executed, 57.10 seconds; 3 declared skips |
| Blob merge | Both shard blobs merged into HTML, JSON and JUnit |
| Final audit | Passed; no missing/unplanned/duplicate results; identity/build consistent |

Preflight verified both accounts, UI/API reachability, anonymous current-user denial, account capacity, the deployed bundle hash and Chromium launch. The deployed UI main JavaScript SHA-256 was `9e6ceeb944d3ccb0d6c999644478d2a91bc74d3ff5dc6768b69cca561904fdc7`.

An earlier exploratory run correctly failed the quality gate on a whitespace-email assertion. The application returned `email can't be blank`; that expectation was corrected to the observed behavior and the complete suite was rerun. The final result above is from that clean full rerun, not a report assembled from selectively passing retries.

`verification-summary.json` contains the credential-free aggregate results. Raw browser authentication artifacts and execution reports are not distributed; a local or CI run regenerates them using the framework's reporting commands.

## Limits

- GitHub Actions has not been dispatched; the supplied workflow needs your repository secret and a real hosted run.
- Only Chromium is configured and checked. Firefox, WebKit, mobile devices and accessibility conformance are not validated.
- The local audited runner executes shard partitions sequentially. This proves partition completeness and report merging, not distributed-runner speedup. The context concurrency test exercises parallel independent browser sessions.
- No destructive or account-creating tests, true rate-limit load tests, DB tests, account-lockout threshold tests or full security assessment were performed.
- The UI bundle hash detects front-end deployment changes only.
- Public environment state and availability can change after this verification.
