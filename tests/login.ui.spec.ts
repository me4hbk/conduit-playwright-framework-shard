import { test, expect } from '../src/fixtures';

test.beforeEach(async ({ login }) => { await login.open(); });

test('@ui @smoke login form and navigation are visible', async ({ page, login }) => {
  await expect(login.email).toBeVisible();
  await expect(login.password).toBeVisible();
  await expect(login.submit).toBeVisible();
  await expect(page.getByRole('link', { name: 'Need an account?' })).toHaveAttribute('href', '/register');
  await expect(login.email).toHaveAttribute('type', 'text');
  await expect(login.password).toHaveAttribute('type', 'password');
});

for (const row of [
  { name: 'both fields empty', email: '', password: '' },
  { name: 'email missing', email: '', password: 'synthetic-invalid' },
  { name: 'password missing', email: 'absent@example.invalid', password: '' },
]) {
  test(`@ui @validation submit disabled with ${row.name}`, async ({ login }) => {
    await login.fill(row.email, row.password);
    await expect(login.submit).toBeDisabled();
  });
}

test('@ui @validation clearing a required field disables submission', async ({ login }) => {
  await login.fill('absent@example.invalid', 'synthetic-invalid');
  await expect(login.submit).toBeEnabled();
  await login.email.clear();
  await expect(login.submit).toBeDisabled();
});

test('@ui @validation malformed email is not blocked by the login form', async ({ login }) => {
  await login.fill('not-an-email', 'synthetic-invalid');
  await expect(login.submit).toBeEnabled();
  await login.submit.click();
  await login.expectRejected();
});

test('@ui password input masks typed content', async ({ login }) => {
  await login.password.fill('synthetic-password');
  await expect(login.password).toHaveAttribute('type', 'password');
  await expect(login.password).toHaveValue('synthetic-password');
});
