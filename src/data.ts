import { randomUUID } from 'node:crypto';
export function uniqueId(run: string, shard: number, worker: number, retry: number): string {
  return `${run}-s${shard}-w${worker}-r${retry}-${randomUUID()}`.replace(/[^a-zA-Z0-9-]/g, '-');
}
// Register only resources owned by this test. No global reset, bulk delete or table truncate.
export class CleanupStack {
  private callbacks: Array<() => Promise<void>> = [];
  add(clean: () => Promise<void>) { this.callbacks.push(clean); }
  async run() {
    const failures: unknown[] = [];
    for (const clean of this.callbacks.reverse()) {
      try { await clean(); } catch (error) { failures.push(error); }
    }
    if (failures.length) throw new Error(`${failures.length} owned resource cleanup operation(s) failed`);
  }
}
