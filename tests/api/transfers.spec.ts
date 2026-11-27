import { test, expect, createCustomer } from '../fixtures/bank';
import { randomUUID } from 'node:crypto';
test('anonymous account access is rejected', async ({ request }) => { expect((await request.get('/api/accounts')).status()).toBe(401); });
test('transfer conserves funds and replay does not debit twice @smoke', async ({ request, customer }) => {
    const data = { from: customer.accounts[0].id, to: customer.accounts[1].id, amount: 12345 };
    const headers = { 'Idempotency-Key': randomUUID() };
    const first = await request.post('/api/transfers', { data, headers });
    expect(first.status()).toBe(201);
    const replay = await request.post('/api/transfers', { data, headers });
    expect(replay.status()).toBe(200);
    expect((await replay.json()).transaction.id).toBe((await first.json()).transaction.id);
    const state = await (await request.get('/api/accounts')).json();
    expect(state.accounts.map((a: {
        balance: number;
    }) => a.balance)).toEqual([87655, 62345]);
    expect(state.transactions).toHaveLength(1);
    expect((await request.post('/api/transfers', { data: { ...data, amount: 100 }, headers })).status()).toBe(409);
});
test('concurrent duplicate requests create one transaction', async ({ request, customer }) => {
    const options = { data: { from: customer.accounts[0].id, to: customer.accounts[1].id, amount: 500 }, headers: { 'Idempotency-Key': randomUUID() } };
    const responses = await Promise.all([request.post('/api/transfers', options), request.post('/api/transfers', options)]);
    expect(responses.map(r => r.status()).sort()).toEqual([200, 201]);
    const state = await (await request.get('/api/accounts')).json();
    expect(state.transactions).toHaveLength(1);
    expect(state.accounts[0].balance).toBe(99500);
});
test('another customer account cannot receive a transfer', async ({ request, customer, playwright }) => {
    const other = await playwright.request.newContext({ baseURL: process.env.BASE_URL || 'http://127.0.0.1:4190' });
    try {
        const second = await createCustomer(other);
        const result = await request.post('/api/transfers', { data: { from: customer.accounts[0].id, to: second.accounts[0].id, amount: 100 }, headers: { 'Idempotency-Key': randomUUID() } });
        expect(result.status()).toBe(404);
        expect((await (await request.get('/api/accounts')).json()).accounts[0].balance).toBe(100000);
    }
    finally {
        await other.dispose();
    }
});
for (const amount of [-1, 0, 1.5, '100', null])
    test(`invalid amount ${JSON.stringify(amount)} cannot change balance`, async ({ request, customer }) => {
        const result = await request.post('/api/transfers', { data: { from: customer.accounts[0].id, to: customer.accounts[1].id, amount }, headers: { 'Idempotency-Key': randomUUID() } });
        expect(result.status()).toBe(422);
        const state = await (await request.get('/api/accounts')).json();
        expect(state.accounts[0].balance).toBe(100000);
        expect(state.transactions).toHaveLength(0);
    });
