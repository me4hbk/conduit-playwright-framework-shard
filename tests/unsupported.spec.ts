import { test } from '../src/fixtures';
import { policyScenarios } from '../src/unsupported';

for (const scenario of policyScenarios) test.skip(scenario, async () => {});
