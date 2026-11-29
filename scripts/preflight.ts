import { chromium } from '@playwright/test';
import { availableParallelism, totalmem, freemem } from 'node:os';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, appendFileSync } from 'node:fs';
import { settings, parseAccounts, validatePool } from '../src/config';

async function fetchBounded(url: string, init?: RequestInit) {
  return fetch(url, { ...init, redirect: 'error', signal: AbortSignal.timeout(15_000) });
}
async function main() {
  if (Number(process.versions.node.split('.')[0]) !== 24) throw new Error('Use Node.js 24');
  const accounts = parseAccounts();
  const mode = validatePool(accounts);
  const htmlResponse = await fetchBounded(`${settings.baseURL}/login`);
  if (!htmlResponse.ok) throw new Error('Application health check failed');
  const html = await htmlResponse.text();
  if (!/conduit/i.test(html)) throw new Error('Unexpected application HTML');
  const script = html.match(/<script[^>]+src=["']([^"']*main[^"']*\.js)["']/i)?.[1];
  if (!script) throw new Error('Could not identify deployed main JavaScript for build consistency');
  const scriptUrl = new URL(script, `${settings.baseURL}/`);
  if (scriptUrl.origin !== new URL(settings.baseURL).origin) throw new Error('Unexpected main bundle origin');
  const bundle = await fetchBounded(scriptUrl.href);
  if (!bundle.ok) throw new Error('Main JavaScript health check failed');
  const appHash = createHash('sha256').update(Buffer.from(await bundle.arrayBuffer())).digest('hex');
  if (process.env.EXPECTED_APP_SHA256 && process.env.EXPECTED_APP_SHA256 !== appHash)
    throw new Error('Deployed application changed since preflight');
  const health = await fetchBounded(`${settings.apiURL}/articles?limit=1&offset=0`);
  if (!health.ok) throw new Error('API health check failed');
  const anonymous = await fetchBounded(`${settings.apiURL}/user`);
  if (![401, 403].includes(anonymous.status)) throw new Error('Anonymous user API access was not denied');
  // No tokens or credential values are persisted or printed.
  for (let index = 0; index < accounts.length; index++) {
    const response = await fetchBounded(`${settings.apiURL}/users/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: accounts[index] }),
    });
    if (!response.ok) throw new Error(`Account slot ${index + 1} failed login verification`);
    const body = await response.json() as { user?: { token?: string } };
    if (!body.user?.token) throw new Error(`Account slot ${index + 1} returned no token`);
  }
  const browser = await chromium.launch();
  const browserVersion = browser.version();
  await browser.close();
  const result = { checkedAt: new Date().toISOString(), appHash, browserVersion,
    node: process.version, cpu: availableParallelism(), memoryGiB: +(totalmem() / 2 ** 30).toFixed(1),
    freeMemoryGiB: +(freemem() / 2 ** 30).toFixed(1), accountCount: accounts.length,
    mode, shards: settings.shards, workers: settings.workers, peakWorkers: settings.shards * settings.workers };
  mkdirSync('audit', { recursive: true });
  writeFileSync('audit/preflight.json', JSON.stringify(result, null, 2));
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `app_hash=${appHash}\n`);
  if (settings.workers > availableParallelism()) console.warn('WORKERS exceeds available CPU parallelism');
  console.log(JSON.stringify(result, null, 2));
}
main().catch(error => {
  // Known errors contain only our own fixed messages, never response bodies or fetch options.
  const message = error instanceof Error && !error.message.includes('fetch') ? error.message : 'Network preflight failed';
  console.error(message); process.exitCode = 1;
});
