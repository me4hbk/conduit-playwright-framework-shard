import { test } from '../src/fixtures';

for (const row of [
  { name: 'missing at sign', email: 'not-an-email', password: 'synthetic-invalid' },
  { name: 'incomplete domain', email: 'absent@', password: 'synthetic-invalid' },
  { name: 'whitespace identity', email: '   ', password: 'synthetic-invalid', error: "email can't be blank" },
  { name: 'unicode identity', email: '不存在@example.invalid', password: 'synthetic-invalid' },
  { name: 'long identity', email: `${'x'.repeat(256)}@example.invalid`, password: 'synthetic-invalid' },
  { name: 'long password', email: 'absent@example.invalid', password: 'x'.repeat(1024) },
  { name: 'special characters', email: 'absent+test@example.invalid', password: '!@#$%^&*()' },
]) {
  test(`@edge rejects ${row.name} without entering a session`, async ({ login }) => {
    await login.open();
    await login.fill(row.email, row.password);
    await login.submit.click();
    await login.expectRejected(row.error);
  });
}
