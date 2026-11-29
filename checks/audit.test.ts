import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyAudits, type Audit } from '../src/audit';
import { policyScenarios } from '../src/unsupported';
const skipKey = JSON.stringify(['unsupported.spec.ts', '', 'chromium', 'unsupported.spec.ts', policyScenarios[0]]);
const plan: Audit = { schema: 1, kind: 'plan', runId: 'run-1', commit: 'commit', appHash: 'hash', shard: 1, total: 2, workers: 1,
  tests: [{ key: 'a', expectedStatus: 'passed' }, { key: 'b', expectedStatus: 'passed' }, { key: skipKey, expectedStatus: 'skipped' }] };
function good(): Audit[] {
  return [1, 2].map((id): Audit => ({ ...plan, kind: 'shard', shard: id, status: 'passed',
    tests: id === 1 ? [{ key: 'a', expectedStatus: 'passed', outcome: 'expected', attempts: 1 },
      { key: skipKey, expectedStatus: 'skipped', outcome: 'skipped', attempts: 0 }]
      : [{ key: 'b', expectedStatus: 'passed', outcome: 'expected', attempts: 1 }] }));
}
const blobs = ['shard-1.zip', 'shard-2.zip'];
test('complete exact coverage with declared skips passes', () => { assert.deepEqual(verifyAudits(plan, good(), blobs), []); });
test('missing shard or missing blob fails', () => {
  assert.ok(verifyAudits(plan, good().slice(0, 1), blobs).length);
  assert.ok(verifyAudits(plan, good(), blobs.slice(0, 1)).length);
});
test('duplicate execution across shards fails', () => {
  const rows = good(); rows[1].tests.push(rows[0].tests[0]);
  assert.ok(verifyAudits(plan, rows, blobs).some(e => e.includes('once')));
});
test('mismatched deployment or run identity fails', () => {
  const rows = good(); rows[1].appHash = 'changed'; rows[1].runId = 'stale';
  assert.ok(verifyAudits(plan, rows, blobs).some(e => e.includes('mismatch')));
});
test('unexpected skip, flaky pass and unexecuted result fail', () => {
  for (const outcome of ['skipped', 'flaky', 'unexpected', undefined]) {
    const rows = good(); rows[1].tests[0].outcome = outcome;
    assert.ok(verifyAudits(plan, rows, blobs).length);
  }
});
test('empty plan and duplicate shard identity fail', () => {
  assert.ok(verifyAudits({ ...plan, tests: [] }, good(), blobs).length);
  const rows = good(); rows[1].shard = 1;
  assert.ok(verifyAudits(plan, rows, blobs).length);
});
test('an unrelated static skip cannot be approved just by appearing in the plan', () => {
  const changed = structuredClone(plan);
  changed.tests[0].expectedStatus = 'skipped';
  assert.ok(verifyAudits(changed, good(), blobs).some(e => e.includes('Unapproved exclusion')));
});
