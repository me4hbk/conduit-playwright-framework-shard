import { expect, type Page } from '@playwright/test';
import type { Account } from '../config';

export class LoginPage {

  constructor(readonly page: Page) { }

  get email() { return this.page.getByPlaceholder('Email', { exact: true }); }
  get password() { return this.page.getByPlaceholder('Password', { exact: true }); }
  get submit() { return this.page.getByRole('button', { name: 'Sign in', exact: true }); }
  get errors() { return this.page.locator('.error-messages'); }



  async open() {
    await this.page.goto('/login');
    await expect(this.page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  }
  async fill(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
  }
  async login(account: Account) {
    await this.fill(account.email, account.password);
    await this.submit.click();
    await this.expectSignedIn();
  }
  async expectSignedIn() {
    await expect(this.page.getByRole('link', { name: /Settings/ })).toBeVisible();
    await expect(this.page).toHaveURL(/\/$/);
    await expect(this.page.getByRole('link', { name: 'Sign in', exact: true })).toHaveCount(0);
  }
  async expectRejected(message = 'email or password is invalid') {
    await expect(this.errors).toContainText(message);
    await expect(this.page).toHaveURL(/\/login$/);
    await expect(this.submit).toBeEnabled();
  }
}
