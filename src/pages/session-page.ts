import { expect, type Page } from '@playwright/test';
export class SessionPage {
  constructor(readonly page: Page) {}
  async logout() {
    await this.page.getByRole('link', { name: /Settings/ }).click();
    await expect(this.page.getByRole('heading', { name: 'Your Settings' })).toBeVisible();
    await this.page.getByRole('button', { name: 'Or click here to logout.', exact: true }).click();
    await expect(this.page.getByRole('link', { name: 'Sign in', exact: true })).toBeVisible();
    await expect(this.page.getByRole('link', { name: /Settings/ })).toHaveCount(0);
  }
}
