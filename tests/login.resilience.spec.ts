import { test, expect } from '../src/fixtures';
import { settings } from '../src/config';

// These check client behavior under simulated failures; they do not establish live server policies.
for (const code of [429, 500]) {
  test(`@simulated HTTP ${code} re-enables login controls`, async ({ page, login }) => {
    await page.route(`${settings.apiURL}/users/login`, route => route.fulfill({
      status: code, contentType: 'application/json', body: JSON.stringify({ errors: { body: ['simulated failure'] } }),
    }));
    await login.open();
    await login.fill('absent@example.invalid', 'synthetic-invalid');
    const response = page.waitForResponse(r => r.url() === `${settings.apiURL}/users/login`);
    await login.submit.click();
    expect((await response).status()).toBe(code);
    await expect(login.submit).toBeEnabled();
    await expect(login.email).toBeEnabled();
    await expect(login.password).toBeEnabled();
    await expect(login.errors).toContainText('simulated failure');
    await expect(page).toHaveURL(/\/login$/);
  });
}
