import { afterAll, afterEach, beforeAll, expect, test } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import {
    readResponse,
    customersSchema,
    customerPageSchema,
    customerSearchSchema,
    workflowViewAcknowledgementSchema,
    workflowAcknowledgementSchema,
} from '@company/data-access';
const url = 'http://localhost/mock/customers';
const server = setupServer(
    http.get(url, () =>
        HttpResponse.json([{ id: '1', name: 'Sample', email: 'sample@example.test' }]),
    ),
);
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
test('validates API payload', async () => {
    expect(await readResponse(await fetch(url), customersSchema)).toHaveLength(1);
});
test('rejects malformed API payload', async () => {
    server.use(http.get(url, () => HttpResponse.json([{ id: 5 }])));
    await expect(readResponse(await fetch(url), customersSchema)).rejects.toMatchObject({
        status: 502,
        message: 'Invalid response',
    });
});

test('preserves HTTP error status without exposing the response body', async () => {
    const response = new Response('private upstream detail', { status: 403 });
    await expect(readResponse(response, customersSchema)).rejects.toMatchObject({
        status: 403,
        message: 'Request failed',
    });
});

test('view response acknowledgement contains no standalone screen configuration', () => {
    const acknowledgement = {
        workflowId: '36a18302-2be2-4d3e-99d3-7a0b62f07c15',
        version: 1,
        screenId: 'A102',
        receiptId: null,
    };
    expect(workflowViewAcknowledgementSchema.safeParse(acknowledgement).success).toBe(true);
    expect(
        workflowViewAcknowledgementSchema.safeParse({ ...acknowledgement, screen: {} }).success,
    ).toBe(false);
    expect(
        workflowViewAcknowledgementSchema.safeParse({ ...acknowledgement, payment: 'monthly' })
            .success,
    ).toBe(false);
    expect(
        workflowViewAcknowledgementSchema.safeParse({ ...acknowledgement, screenId: 'unknown' })
            .success,
    ).toBe(false);
    expect(
        workflowAcknowledgementSchema.safeParse({ ...acknowledgement, payment: 'monthly' }).success,
    ).toBe(true);
    expect(
        workflowAcknowledgementSchema.safeParse({
            ...acknowledgement,
            payment: 'monthly',
            screen: {},
        }).success,
    ).toBe(false);
});
test('customer search transport bounds request and response', () => {
    expect(customerSearchSchema.safeParse({ query: '', offset: 0, limit: 20 }).success).toBe(true);
    expect(customerSearchSchema.safeParse({ query: '', offset: 0, limit: 51 }).success).toBe(false);
    expect(
        customerSearchSchema.safeParse({ query: 'x'.repeat(201), offset: 0, limit: 20 }).success,
    ).toBe(false);
    const page = { items: [], total: 0, totalCustomers: 5, offset: 0, limit: 20 };
    expect(customerPageSchema.safeParse(page).success).toBe(true);
    expect(customerPageSchema.safeParse({ ...page, total: 6 }).success).toBe(false);
});
