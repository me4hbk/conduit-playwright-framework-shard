import type { FullConfig, FullResult, Reporter, Suite, TestCase } from '@playwright/test/reporter';
import { mkdirSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { settings } from '../config';
import type { Audit, TestRecord } from '../audit';

export default class AuditReporter implements Reporter {
  private tests: TestCase[] = [];
  private config!: FullConfig;
  private key(test: TestCase) {
    return JSON.stringify([relative(this.config.rootDir, test.location.file).replace(/\\/g, '/'), ...test.titlePath()]);
  }
  private records(completed: boolean): TestRecord[] {
    return this.tests.map(t => ({ key: this.key(t), expectedStatus: t.expectedStatus,
      ...(completed ? { outcome: t.outcome(), attempts: t.results.filter(r => r.status !== 'skipped').length,
        durationMs: t.results.reduce((sum, r) => sum + r.duration, 0) } : {}) }));
  }
  private write(kind: 'plan' | 'shard', result?: FullResult) {
    const data: Audit = { schema: 1, kind, runId: settings.runId,
      commit: process.env.GITHUB_SHA || process.env.SOURCE_COMMIT || 'local',
      appHash: process.env.EXPECTED_APP_SHA256 || 'not-pinned',
      shard: settings.shard, total: settings.shards, workers: settings.workers,
      tests: this.records(!!result), ...(result ? { status: result.status, durationMs: result.duration } : {}) };
    const dir = process.env.AUDIT_DIR || 'audit';
    mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${kind === 'plan' ? 'plan' : `shard-${settings.shard}`}.json`, JSON.stringify(data, null, 2));
  }
  onBegin(config: FullConfig, suite: Suite) {
    this.config = config;
    this.tests = suite.allTests();
    if (process.env.AUDIT_MODE === 'plan') this.write('plan');
  }
  onEnd(result: FullResult) {
    if (process.env.AUDIT_MODE !== 'plan') this.write('shard', result);
  }
}
