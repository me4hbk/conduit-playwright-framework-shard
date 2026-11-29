import { test, expect } from '../src/fixtures';
import { LoginPage } from '../src/pages/login-page';
import { settings } from '../src/config';

test('@process three bounded unknown-user failures can be followed by valid login', async ({ login, account, dataId }) => {
  await login.open();
  for (let attempt = 1; attempt <= 3; attempt++) {
    await login.fill(`absent-${dataId.slice(-32)}@example.invalid`, `synthetic-invalid-${attempt}`);
    await login.submit.click();
    await login.expectRejected();
  }
  await login.login(account);
});

test('@process failed login can recover by correcting credentials', async ({ login, account, dataId }) => {
  await login.open();
  await login.fill(`absent-${dataId.slice(-32)}@example.invalid`, 'synthetic-invalid');
  await login.submit.click();
  await login.expectRejected();
  await login.login(account);
});

test('@isolation separate browser contexts have independent authentication', async ({ login, account, browser }) => {
  await login.open();
  await login.login(account);
  const other = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  try {
    const second = new LoginPage(await other.newPage());
    await second.page.goto(`${new URL(login.page.url()).origin}/settings`);
    await expect(second.page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
    await expect(second.page.getByRole('heading', { name: 'Your Settings' })).toHaveCount(0);
    await login.expectSignedIn();
  } finally { await other.close(); }
});

test('@isolation simultaneous contexts can authenticate without sharing browser state', async ({ login, account, browser }) => {
  const other = await browser.newContext({ baseURL: settings.baseURL, storageState: { cookies: [], origins: [] } });
  try {
    const second = new LoginPage(await other.newPage());
    await Promise.all([login.open(), second.open()]);
    await Promise.all([login.login(account), second.login(account)]);
    await Promise.all([login.page.reload(), second.page.reload()]);
    await Promise.all([login.expectSignedIn(), second.expectSignedIn()]);
  } finally { await other.close(); }
});
