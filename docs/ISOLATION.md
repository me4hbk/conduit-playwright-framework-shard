# Account, session and data isolation

## Account allocation

The default `exclusive` mode reserves one distinct existing account for every potential shard/worker slot:

```text
slot = (SHARD_INDEX - 1) * WORKERS + parallelIndex
minimum pool size = SHARD_TOTAL * WORKERS
```

For 2 shards × 1 worker, slots 0 and 1 use separate accounts. For 4 shards × 2 workers, supply 8 accounts. Pool validation rejects duplicate email identities and insufficient capacity. `parallelIndex` is stable across Playwright worker restarts; `workerIndex` is not. Run ID is used in test data, rather than an unbounded hash that could collide when selecting a finite account pool.

An account can be used by multiple tests on its assigned worker, but no browser context or mutable session is shared between tests. The two-context concurrency test intentionally logs the allocated account into two independent contexts to check the observed login/session behavior. It performs no server-side mutations. The suite's regular login user is its only verified role.

`shared-readonly` mode allows account reuse with modulo allocation and is intended only for this read-only suite. Independent contexts isolate cookies/storage, **not** server-side account state. Use exclusive allocation before extending the suite to mutate data.

## Multiple simultaneous pipelines

The delivered workflow uses one repository-wide concurrency group with `cancel-in-progress: false`. This prevents two active runs of that workflow from competing for the fixed pool. GitHub may replace an older pending run with a newer pending run; this is not a durable distributed lease service.

Local runs, other workflows and other repositories are outside that group. Reserve a separate pool for each, or integrate an external atomic lease service keyed by run ID, shard and worker. The framework deliberately does not claim that UUID names reserve real accounts. A production lease needs atomic acquire/release, TTL renewal, owner checks and recovery after canceled jobs.

## Test-owned data and cleanup

`dataId` includes run, shard, parallel worker, retry and UUID. Synthetic unknown-user emails end in the reserved `.invalid` domain. No test depends on an article, account or session created by another test.

`CleanupStack` runs registered callbacks in reverse order, continues after one failure and reports cleanup failure. Example for future mutation tests:

```ts
test('owned resource example', async ({ dataId, cleanup }) => {
  // Create a resource through an approved API, tagged with dataId.
  // Immediately register cleanup using the returned immutable resource ID.
  // cleanup.add(async () => deleteExactlyThisResource(resourceId, dataId));
  // Perform assertions on this resource only.
});
```

The delivered tests create no server-side resources, so no deletion or global teardown is needed. Browser contexts, including additional manually created contexts, are closed in teardown/finally. Never truncate shared tables, clear another shard's data or reset shared profiles from a shard.

## Fixture and setup scopes

| Mechanism | Scope |
|---|---|
| CI prepare job | Once per workflow invocation |
| Preflight | Once in prepare and once per shard runner |
| Worker account fixture | Once per Playwright worker process; same slot after restart |
| Page/context fixture | Fresh for each test and retry |
| Unique data and cleanup stack | Per test attempt |
| Static module values | Process-local; run ID explicitly propagated to subprocesses |
| `beforeAll` or Playwright global setup | Not used for shared mutable environment provisioning |

No authentication file is written. If storage-state caching is introduced later, create state independently for each reserved identity, keep it in ignored private paths and exclude it from uploaded artifacts.
