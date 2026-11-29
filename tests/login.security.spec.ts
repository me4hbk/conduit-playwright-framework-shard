import { test, expect } from '../src/fixtures';
import { settings } from '../src/config';

test('@security @smoke unauthenticated settings navigation is guarded', async ({ page }) => {
  await page.goto('/settings');
  await expect(page).toHaveURL(`${settings.baseURL}/`);
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your Settings' })).toHaveCount(0);
});

test('@security unauthenticated current-user API denies access', async ({ request }) => {
  const response = await request.get(`${settings.apiURL}/user`);
  expect([401, 403]).toContain(response.status());
});

test('@security logout persists across reload and protected navigation', async ({ login, account, session, page }) => {
  await login.open();
  await login.login(account);
  await session.logout();
  await page.reload();
  await expect(page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
  await page.goto('/settings');
  await expect(page).toHaveURL(`${settings.baseURL}/`);
  await expect(page.getByRole('heading', { name: 'Your Settings' })).toHaveCount(0);
});

for (const row of [
  { name: 'SQL-shaped input', value: "' OR '1'='1" },
  { name: 'script-shaped input', value: '<script>alert("test-marker")</script>' },
]) {
  test(`@security ${row.name} does not grant a session or execute a dialog`, async ({ login, page }) => {
    let dialogs = 0;
    page.on('dialog', async dialog => { dialogs++; await dialog.dismiss(); });
    await login.open();
    await login.fill(row.value, 'synthetic-invalid');
    await login.submit.click();
    await login.expectRejected();
    expect(dialogs).toBe(0);
    await expect(page.getByRole('link', { name: /Settings/ })).toHaveCount(0);
  });
}
