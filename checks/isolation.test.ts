import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accountSlot, parseAccounts, selectAccount, settings } from '../src/config';
import { CleanupStack, uniqueId } from '../src/data';

test('account slots do not overlap between shards or parallel workers', () => {
  const slots = Array.from({ length: 4 }, (_, s) => Array.from({ length: 3 }, (_, w) => accountSlot(s + 1, 3, w))).flat();
  assert.equal(new Set(slots).size, 12);
  assert.deepEqual(slots, Array.from({ length: 12 }, (_, i) => i));
});
test('pool rejects malformed data without echoing secrets', () => {
  assert.throws(() => parseAccounts('private-not-json'), error => error instanceof Error && !error.message.includes('private-not-json'));
  assert.throws(() => parseAccounts('[{"email":"bad","password":"private-value"}]'));
  assert.throws(() => parseAccounts('[{"email":"a@example.com","password":"x"},{"email":"A@example.com","password":"y"}]'));
});
test('exclusive allocation rejects an undersized pool', () => {
  const previous = process.env.ACCOUNT_MODE;
  process.env.ACCOUNT_MODE = 'exclusive';
  try {
    assert.throws(() => selectAccount([{ email: 'a@example.com', password: 'x' }], settings.shards * settings.workers));
  } finally { if (previous === undefined) delete process.env.ACCOUNT_MODE; else process.env.ACCOUNT_MODE = previous; }
});
test('retry and run data identifiers stay unique', () => {
  const ids = Array.from({ length: 1000 }, (_, i) => uniqueId('run', i % 4, i % 2, i % 3));
  assert.equal(new Set(ids).size, ids.length);
});
test('owned cleanup runs in reverse order and continues after a failure', async () => {
  const calls: number[] = [];
  const cleanup = new CleanupStack();
  cleanup.add(async () => { calls.push(1); });
  cleanup.add(async () => { calls.push(2); throw new Error('synthetic failure'); });
  cleanup.add(async () => { calls.push(3); });
  await assert.rejects(cleanup.run());
  assert.deepEqual(calls, [3, 2, 1]);
});
