import { mkdirSync, mkdtempSync, copyFileSync, readFileSync, existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { settings } from '../src/config';
import { playwright } from './cli';

const requireFromHere = createRequire(__filename);
function script(name: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [requireFromHere.resolve('tsx/cli'), `scripts/${name}.ts`], { stdio: 'inherit', env: process.env });
    child.once('error', reject); child.once('exit', code => resolve(code ?? 1));
  });
}
async function main() {
  process.env.RUN_ID = settings.runId;
  if (await script('preflight')) throw new Error('Preflight failed');
  process.env.EXPECTED_APP_SHA256 = JSON.parse(readFileSync('audit/preflight.json', 'utf8')).appHash;
  if (await script('plan')) throw new Error('Plan failed');
  mkdirSync('audit', { recursive: true });
  const scratch = mkdtempSync(path.resolve('audit', 'local-shards-'));
  // Sequential shard invocations reproduce distributed partitioning without multiplying local load.
  // CI executes these same partitions on separate runners in parallel.
  let failed = false;
  for (let id = 1; id <= settings.shards; id++) {
    const shardDir = path.join(scratch, `shard-${id}`);
    mkdirSync(shardDir, { recursive: true });
    const blob = path.join(shardDir, `shard-${id}.zip`);
    const code = await playwright(['test', `--shard=${id}/${settings.shards}`], {
      SHARD_INDEX: String(id), AUDIT_DIR: shardDir, PLAYWRIGHT_BLOB_OUTPUT_FILE: blob,
    });
    failed ||= code !== 0;
  }
  // Only current-run files are copied; old files can never satisfy a missing shard.
  const { rmSync } = await import('node:fs');
  const dest = path.resolve('all-artifacts');
  if (path.dirname(dest) !== process.cwd()) throw new Error('Unsafe artifact directory');
  rmSync(dest, { recursive: true, force: true });
  for (const sub of ['audit', 'blob-report']) mkdirSync(path.join(dest, sub), { recursive: true });
  for (let id = 1; id <= settings.shards; id++) {
    for (const [file, sub] of [[`shard-${id}.json`, 'audit'], [`shard-${id}.zip`, 'blob-report']]) {
      const source = path.join(scratch, `shard-${id}`, file);
      if (existsSync(source)) copyFileSync(source, path.join(dest, sub, file));
    }
  }
  const merged = await playwright(['merge-reports', '--config=merge.config.ts', 'all-artifacts/blob-report']);
  const verified = await script('verify-run');
  if (failed || merged || verified) process.exitCode = 1;
}
main().catch(() => { console.error('Sharded execution failed; review preflight and shard output'); process.exitCode = 1; });
