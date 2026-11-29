import { policyScenarios } from './unsupported';
export interface TestRecord {
  key: string;
  expectedStatus: string;
  outcome?: string;
  attempts?: number;
  durationMs?: number;
}
export interface Audit {
  schema: 1;
  kind: 'plan' | 'shard';
  runId: string;
  commit: string;
  appHash: string;
  shard: number;
  total: number;
  workers: number;
  status?: string;
  durationMs?: number;
  tests: TestRecord[];
}
export function verifyAudits(plan: Audit, shards: Audit[], blobNames: string[]): string[] {
  const errors: string[] = [];
  if (plan.kind !== 'plan' || plan.schema !== 1 || plan.tests.length === 0) errors.push('Missing or empty full-suite plan');
  const expected = new Map(plan.tests.map(t => [t.key, t]));
  for (const test of plan.tests) {
    if (test.expectedStatus === 'skipped') {
      let path: string[] = [];
      try { path = JSON.parse(test.key); } catch { /* invalid keys fail the exclusion check */ }
      if (path[0] !== 'unsupported.spec.ts' || !policyScenarios.includes(path[path.length - 1]))
        errors.push(`Unapproved exclusion in full-suite plan: ${test.key}`);
    }
  }
  if (expected.size !== plan.tests.length) errors.push('Duplicate keys in the full-suite plan');
  if (shards.length !== plan.total) errors.push(`Expected ${plan.total} shard manifests, received ${shards.length}`);
  const seen = new Map<string, number>();
  const shardIds = new Set<number>();
  for (const shard of shards) {
    if (shard.schema !== 1 || shard.kind !== 'shard' || shard.shard < 1 || shard.shard > plan.total || shardIds.has(shard.shard))
      errors.push('Invalid or duplicate shard identity');
    shardIds.add(shard.shard);
    if (shard.runId !== plan.runId || shard.commit !== plan.commit || shard.appHash !== plan.appHash ||
      shard.total !== plan.total || shard.workers !== plan.workers) errors.push(`Shard ${shard.shard} run/config/build mismatch`);
    if (shard.status !== 'passed') errors.push(`Shard ${shard.shard} did not pass`);
    for (const test of shard.tests) {
      seen.set(test.key, (seen.get(test.key) || 0) + 1);
      const planned = expected.get(test.key);
      if (!planned) errors.push(`Unplanned test: ${test.key}`);
      else if (planned.expectedStatus !== test.expectedStatus) errors.push(`Changed expected status: ${test.key}`);
      if (test.outcome === 'skipped') {
        if (planned?.expectedStatus !== 'skipped') errors.push(`Unexpected skip: ${test.key}`);
      } else if (test.outcome !== 'expected' || !test.attempts) {
        errors.push(`Failed, flaky or unexecuted test: ${test.key}`);
      } else if (test.expectedStatus !== 'passed') errors.push(`Unexpected expected-failure test: ${test.key}`);
    }
  }
  for (let id = 1; id <= plan.total; id++) {
    if (!shardIds.has(id)) errors.push(`Missing shard ${id}`);
    if (!blobNames.includes(`shard-${id}.zip`)) errors.push(`Missing blob for shard ${id}`);
  }
  if (blobNames.length !== plan.total || new Set(blobNames).size !== blobNames.length) errors.push('Unexpected blob count');
  for (const key of expected.keys()) {
    if (seen.get(key) !== 1) errors.push(`Test must occur once across shards (found ${seen.get(key) || 0}): ${key}`);
  }
  return errors;
}
