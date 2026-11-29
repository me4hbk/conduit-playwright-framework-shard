import { test as base, expect } from '@playwright/test';
import { parseAccounts, selectAccount, settings, type Account } from './config';
import { LoginPage } from './pages/login-page';
import { SessionPage } from './pages/session-page';
import { CleanupStack, uniqueId } from './data';

type TestFixtures = {
  login: LoginPage;
  session: SessionPage;
  dataId: string;
  cleanup: CleanupStack
};
type WorkerFixtures = {
  account: Account
};


export const test = base.extend<TestFixtures, WorkerFixtures>({

  account: [async ({ }, use, info) => {
    // parallelIndex survives worker restart; workerIndex does not. No auth file shared across tests.
    if (info.config.workers !== settings.workers) throw new Error('Set WORKERS instead of overriding --workers');
    const actualShard = info.config.shard;
    if (actualShard && (actualShard.current !== settings.shard || actualShard.total !== settings.shards))
      throw new Error('CLI --shard must match SHARD_INDEX and SHARD_TOTAL; use npm run test:sharded');
    await use(selectAccount(parseAccounts(), info.parallelIndex));
  }, { scope: 'worker' }],


  login: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  session: async ({ page }, use) => {
    await use(new SessionPage(page));
  },
  dataId: async ({ }, use, info) => {
    await use(uniqueId(settings.runId, settings.shard, info.parallelIndex, info.retry));
  },
  cleanup: async ({ }, use) => {
    const cleanup = new CleanupStack();
    try { await use(cleanup); }
    finally { await cleanup.run(); }
  },
});
export { expect };
