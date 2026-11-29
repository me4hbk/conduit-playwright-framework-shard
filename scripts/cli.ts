import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const requireFromHere = createRequire(__filename);
export function playwright(args: string[], extra: NodeJS.ProcessEnv = {}): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [requireFromHere.resolve('@playwright/test/cli'), ...args], {
      env: { ...process.env, ...extra }, stdio: 'inherit',
    });
    child.once('error', reject);
    child.once('exit', code => resolve(code ?? 1));
  });
}
