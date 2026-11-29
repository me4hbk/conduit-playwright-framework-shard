import { playwright } from './cli';
import { settings } from '../src/config';
async function main() {
  const code = await playwright(['test', '--list', '--reporter=./src/reporters/audit-reporter.ts'], {
    AUDIT_MODE: 'plan', RUN_ID: settings.runId,
  });
  if (code) throw new Error('Test discovery failed');
  console.log('Full-suite plan saved to audit/plan.json');
}
main().catch(() => { console.error('Plan generation failed'); process.exitCode = 1; });
