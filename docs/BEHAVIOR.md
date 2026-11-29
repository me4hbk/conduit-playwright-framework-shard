# Observed behavior and test coverage

Target: https://conduit.bondaracademy.com. Browser observations were made on **29 November 2026 (Asia/Calcutta)**. The supplied SauceDemo URL was investigated first, then replaced by Conduit on explicit user instruction.

## Credential verification

- SauceDemo rejected the originally supplied email/password pairs. Its login uses a username rather than an email contract; its displayed public demo account successfully opened inventory.
- Conduit accepted both supplied accounts. The first password in the earlier message had an ambiguous trailing backslash. Entering it literally was rejected; omitting it succeeded. The second supplied pair succeeded.
- Actual email addresses, passwords and tokens have intentionally been omitted from this distribution. Enter the verified values locally or in a CI secret. The test project does not need or contain SauceDemo credentials.
- Both accounts are regular users in the scope of this suite. No administrator role, RBAC policy or special authorization role was established.

## Contract used by the tests

| Area | Verified behavior / assertion |
|---|---|
| UI | Sign in heading; Email and Password placeholders; Sign in button; registration navigation |
| Required fields | Sign in disabled with both fields empty or either one empty |
| Masking | Password input has `type=password` |
| Email syntax | Email input is `type=text`; `not-an-email` can be submitted and gets `email or password is invalid` |
| Success | Authenticated home navigation exposes Settings and removes Sign in |
| Failure | Invalid credentials leave user on `/login`, display generic error and re-enable the form |
| Whitespace | A whitespace-only email can be submitted but returns `email can't be blank` |
| Session | Reload preserves login; logout from Settings returns signed-out navigation |
| Protected UI | Anonymous `/settings` navigation redirects to the home page |

Exact edge and process assertions are exercised by the automated suite; see VERIFICATION.md for actual run outcomes. A form accepting a malformed email for submission does **not** demonstrate that a malformed email can authenticate.

## Coverage map

| File | Scenarios |
|---|---|
| `login.ui.spec.ts` | Visible controls, required-field disabled states, clearing fields, malformed email submission, masking |
| `login.functional.spec.ts` | Valid/unknown/wrong-password login, Enter key, logout, reload persistence, credentials absent from URL |
| `login.edge.spec.ts` | Missing at sign, incomplete domain, whitespace, Unicode, long identity/password, punctuation |
| `login.process.spec.ts` | Three unknown-user failures followed by valid login, correction after failure, fresh-context isolation, concurrent context login |
| `login.security.spec.ts` | UI route guard, anonymous current-user API denial, logout persistence, two bounded injection-shaped inputs |
| `login.resilience.spec.ts` | **Simulated** HTTP 429 and 500 via request interception; UI recovers its enabled controls |
| `unsupported.spec.ts` | Explicitly skipped lockout threshold, password complexity policy and server token revocation contract |

## Unsupported and deliberately bounded scenarios

1. **Lockout after N failures:** no approved threshold or reset mechanism was established. The suite makes only three attempts against a unique nonexistent identity, then logs in normally. This does not measure a real account's threshold, rate limit or lockout duration. The wrong-password case sends one failure against an allocated real account (possibly twice with a CI retry).
2. **Login password complexity/minimum length:** no published policy was established. Login should validate existing credentials; registration policy must be investigated separately. No invented minimum length is asserted.
3. **Server token revocation on logout:** browser logout and route guards are tested. Revocation of previously issued bearer tokens is a separate contract and is not claimed.
4. **Security breadth:** UI payload rejection does not prove absence of SQL injection, XSS, CSRF, token theft, enumeration or backend authorization weaknesses. No fuzzing, flooding, credential spraying or brute force is performed.
5. **Real throttling/outage:** 429/500 tests are explicitly simulated. They verify client handling only, not live infrastructure policy.

If application behavior changes, confirm the product requirement before changing expected results. Preserve genuine defects as failures with evidence; do not replace them with permanent retries or broad skips.
