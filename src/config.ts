import dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
dotenv.config({ quiet: true });

export interface Account { email: string; password: string }

export function integer(name: string, fallback: number, max = 32): number {
  const raw = process.env[name] ?? String(fallback);
  if (!/^\d+$/.test(raw) || +raw < 1 || +raw > max) throw new Error(`${name} must be an integer from 1 to ${max}`);
  return +raw;
}
export function httpUrl(name: string, fallback: string): string {
  const url = new URL(process.env[name] || fallback);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
    throw new Error(`${name} must be an HTTPS URL without embedded credentials, query or fragment`);
  return url.href.replace(/\/$/, '');
}
export const settings = {
  baseURL: httpUrl('BASE_URL', 'https://conduit.bondaracademy.com'),
  apiURL: httpUrl('API_URL', 'https://conduit-api.bondaracademy.com/api'),
  shards: integer('SHARD_TOTAL', 2, 8),
  shard: integer('SHARD_INDEX', 1, 8),
  workers: integer('WORKERS', 1, 4),
  runId: process.env.RUN_ID || (process.env.GITHUB_RUN_ID
    ? `${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT || '1'}` : `local-${randomUUID()}`),
  diagnostics: process.env.CAPTURE_DIAGNOSTICS === 'true',
};
if (settings.shard > settings.shards) throw new Error('SHARD_INDEX exceeds SHARD_TOTAL');

export function parseAccounts(raw = process.env.ACCOUNT_POOL_JSON): Account[] {
  let rows: unknown;
  try { rows = JSON.parse(raw || '[]'); } catch { throw new Error('ACCOUNT_POOL_JSON must be valid JSON; values omitted for security'); }
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Configure ACCOUNT_POOL_JSON with existing Conduit test accounts');
  const accounts = rows.map((row: unknown) => {
    const r = row as Partial<Account> | null;
    if (!r || typeof r.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) ||
      typeof r.password !== 'string' || !r.password || r.password === 'REPLACE_ME')
      throw new Error('Every account needs a valid email and non-placeholder password; values omitted');
    return { email: r.email, password: r.password };
  });
  if (new Set(accounts.map(a => a.email.toLowerCase())).size !== accounts.length)
    throw new Error('Account pool contains duplicate email identities');
  return accounts;
}
export function accountSlot(shard: number, workers: number, parallelIndex: number): number {
  return (shard - 1) * workers + parallelIndex;
}
export function validatePool(accounts: Account[]): 'exclusive' | 'shared-readonly' {
  const mode = process.env.ACCOUNT_MODE || 'exclusive';
  if (mode !== 'exclusive' && mode !== 'shared-readonly') throw new Error('Invalid ACCOUNT_MODE');
  const needed = mode === 'exclusive' ? settings.shards * settings.workers : 1;
  if (accounts.length < needed) throw new Error(`Account pool requires ${needed} unique accounts for this topology`);
  return mode;
}
export function selectAccount(accounts: Account[], parallelIndex: number): Account {
  const mode = validatePool(accounts);
  const slot = accountSlot(settings.shard, settings.workers, parallelIndex);
  const account = accounts[mode === 'exclusive' ? slot : slot % accounts.length];
  if (!account) throw new Error('Worker index exceeds the reserved account pool; do not override --workers');
  return account;
}
