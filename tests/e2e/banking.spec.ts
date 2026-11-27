import { test, expect } from '../fixtures/bank';
import { BankPage } from '../pages/bank.page';
import { randomUUID } from 'node:crypto';
test('registration creates an account @smoke', async ({ page }) => {
    await page.goto('/');
    const form = page.locator('#register');
    await form.getByLabel('Name', { exact: true }).fill('New Customer');
    await form.getByLabel('Email', { exact: true }).fill(`register-${randomUUID()}@example.com`);
    await form.getByLabel('Password', { exact: true }).fill('Password12345');
    await form.getByRole('button').click();
    await expect(page.getByRole('status')).toHaveText('Account created. You can sign in now.');
});
test('login, transfer and reload preserve balances @smoke', async ({ page, customer }) => {
    const bank = new BankPage(page);
    await bank.login(customer);
    await bank.transfer('125.50');
    await expect(page.getByRole('status')).toHaveText('Transfer completed');
    await bank.expectBalance('Checking', '$874.50');
    await bank.expectBalance('Savings', '$625.50');
    await expect(page.locator('#history')).toContainText('Checking ? Savings: $125.50');
    await page.reload();
    await bank.expectBalance('Checking', '$874.50');
});
test('invalid credentials show an error', async ({ page }) => {
    await page.goto('/');
    const form = page.locator('#login');
    await form.getByLabel('Email', { exact: true }).fill('unknown@example.com');
    await form.getByLabel('Password', { exact: true }).fill('wrong');
    await form.getByRole('button').click();
    await expect(page.getByRole('status')).toHaveText('Invalid email or password');
});
for (const [amount, error] of [['1000.01', 'Insufficient funds'], ['0', 'Choose different accounts and a positive amount in cents'], ['1.001', 'Enter an amount with at most two decimal places']])
    test(`rejects transfer ${amount}`, async ({ page, customer }) => {
        const bank = new BankPage(page);
        await bank.login(customer);
        await bank.transfer(amount);
        await expect(page.getByRole('status')).toHaveText(error);
        await bank.expectBalance('Checking', '$1,000.00');
        await expect(page.locator('#history')).toHaveText('No transactions yet');
    });
test('service failure allows safe retry', async ({ page, customer }) => {
    const bank = new BankPage(page);
    await bank.login(customer);
    await page.route('**/api/transfers', route => route.fulfill({ status: 503, json: { error: 'Temporarily unavailable' } }), { times: 1 });
    await bank.transfer('50');
    await expect(page.getByRole('status')).toHaveText('Temporarily unavailable');
    await bank.expectBalance('Checking', '$1,000.00');
    await bank.transfer('50');
    await expect(page.getByRole('status')).toHaveText('Transfer completed');
    await bank.expectBalance('Checking', '$950.00');
});
test('logout removes access after reload', async ({ page, customer }) => {
    await new BankPage(page).login(customer);
    await page.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(page.getByRole('status')).toHaveText('Signed out');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Your banking test lab' })).toBeVisible();
    await expect(page.locator('#dashboard')).toBeHidden();
});
test('lost response retry does not debit money twice', async ({ page, customer }) => {
    const bank = new BankPage(page);
    await bank.login(customer);
    await page.route('**/api/transfers', async (route) => {
        await route.fetch();
        await route.fulfill({ status: 504, json: { error: 'Response lost. Retry safely.' } });
    }, { times: 1 });
    await bank.transfer('75');
    await expect(page.getByRole('status')).toHaveText('Response lost. Retry safely.');
    await bank.transfer('75');
    await expect(page.getByRole('status')).toHaveText('Transfer completed');
    await bank.expectBalance('Checking', '$925.00');
    await expect(page.locator('#history li')).toHaveCount(1);
});
