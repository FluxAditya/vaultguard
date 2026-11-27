import { type Page, expect } from '@playwright/test';
import { type Customer } from '../fixtures/bank';
export class BankPage {
    constructor(readonly page: Page) { }
    async login(customer: Customer) {
        await this.page.goto('/');
        const form = this.page.locator('#login');
        await form.getByLabel('Email', { exact: true }).fill(customer.email);
        await form.getByLabel('Password', { exact: true }).fill(customer.password);
        await form.getByRole('button', { name: 'Sign in', exact: true }).click();
        await expect(this.page.getByRole('heading', { name: 'Account overview' })).toBeVisible();
    }
    async transfer(amount: string) {
        await this.page.getByLabel('Amount ($)', { exact: true }).fill(amount);
        await this.page.getByRole('button', { name: 'Transfer money', exact: true }).click();
    }
    async expectBalance(account: string, amount: string) { await expect(this.page.getByRole('article', { name: account + ' account' })).toContainText(amount); }
}
