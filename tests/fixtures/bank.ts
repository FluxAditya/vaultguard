import { test as base, expect, type APIRequestContext } from '@playwright/test';
import { randomUUID } from 'node:crypto';
export type Account = {
    id: string;
    name: string;
    balance: number;
};
export type Customer = {
    name: string;
    email: string;
    password: string;
    accounts: Account[];
};
export async function createCustomer(api: APIRequestContext): Promise<Customer> {
    const customer = { name: 'Test Customer', email: `test-${randomUUID()}@example.com`, password: 'DemoPassword123!' };
    expect((await api.post('/api/register', { data: customer })).status()).toBe(201);
    const login = await api.post('/api/login', { data: customer });
    expect(login.status()).toBe(200);
    return { ...customer, accounts: (await login.json()).accounts };
}
export const test = base.extend<{
    customer: Customer;
}>({ customer: async ({ request }, use) => { await use(await createCustomer(request)); } });
export { expect };
