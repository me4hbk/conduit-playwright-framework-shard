import { test, expect } from '../src/fixtures';

test('@functional @smoke valid credentials establish a session', async ({ login, account }) => {
  await login.open();
  await login.login(account);
});

test('@functional keyboard Enter submits valid credentials', async ({ login, account }) => {
  await login.open();
  await login.fill(account.email, account.password);
  await login.password.press('Enter');
  await login.expectSignedIn();
});

test('@functional unknown identity is rejected', async ({ login, dataId }) => {
  await login.open();
  await login.fill(`absent-${dataId.slice(-40)}@example.invalid`, 'synthetic-invalid');
  await login.submit.click();
  await login.expectRejected();
});

test('@functional one incorrect password is rejected', async ({ login, account }) => {
  await login.open();
  await login.fill(account.email, `${account.password}-deliberately-wrong`);
  await login.submit.click();
  await login.expectRejected();
});

test('@functional @smoke logout removes authenticated navigation', async ({ login, account, session }) => {
  await login.open();
  await login.login(account);
  await session.logout();
});

test('@functional session survives a page reload', async ({ login, account, page }) => {
  await login.open();
  await login.login(account);
  await page.reload();
  await login.expectSignedIn();
});

test('@functional login does not place credentials in the URL', async ({ login, account, page }) => {
  await login.open();
  await login.login(account);
  const url = new URL(page.url());
  expect(url.search).toBe('');
  expect(url.hash).toBe('');
  expect(url.username).toBe('');
  expect(url.password).toBe('');
});
