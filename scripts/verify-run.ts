import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { verifyAudits, type Audit } from '../src/audit';

function main() {
  const plan = JSON.parse(readFileSync('audit/plan.json', 'utf8')) as Audit;
  const dir = 'all-artifacts/audit';
  const shards = readdirSync(dir).filter(f => /^shard-\d+\.json$/.test(f))
    .map(f => JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) as Audit);
  const blobs = readdirSync('all-artifacts/blob-report').filter(f => f.endsWith('.zip'));
  const errors = verifyAudits(plan, shards, blobs);
  const durations = shards.map(s => ({ shard: s.shard, durationMs: s.durationMs,
    executed: s.tests.filter(t => t.outcome !== 'skipped').length,
    retries: s.tests.reduce((n, t) => n + Math.max(0, (t.attempts || 0) - 1), 0) }));
  const seconds = durations.map(s => (s.durationMs || 0) / 1000);
  const metrics = { valid: errors.length === 0, totalTests: plan.tests.length, shards: durations,
    durationRatio: Math.min(...seconds) > 0 ? Math.max(...seconds) / Math.min(...seconds) : null, errors };
  mkdirSync('playwright-report', { recursive: true });
  writeFileSync('playwright-report/shard-metrics.json', JSON.stringify(metrics, null, 2));
  console.log(JSON.stringify(metrics, null, 2));
  if (errors.length) process.exitCode = 1;
}
try { main(); } catch { console.error('Audit failed: missing, malformed or incomplete shard inputs'); process.exitCode = 1; }
