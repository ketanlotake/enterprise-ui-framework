import { afterAll, afterEach, beforeAll, expect, test } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import {
    readResponse,
    customersSchema,
    workflowResponseSchema,
} from '@company/data-access';
import { resolveApplicationScreen } from '@company/platform-context';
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

test('workflow response requires the matching destination configuration', () => {
    const acknowledgement = {
        workflowId: '36a18302-2be2-4d3e-99d3-7a0b62f07c15',
        version: 1,
        screenId: 'A102',
        receiptId: null,
        payment: 'monthly',
    };
    const scope = { tenantId: 'beta', productId: 'life' } as const;
    const screen = resolveApplicationScreen(scope, 'A102');
    expect(workflowResponseSchema.safeParse({ ...acknowledgement, screen }).success).toBe(true);
    expect(workflowResponseSchema.safeParse(acknowledgement).success).toBe(false);
    expect(
        workflowResponseSchema.safeParse({
            ...acknowledgement,
            screen: resolveApplicationScreen(scope, 'A101'),
        }).success,
    ).toBe(false);
    expect(
        workflowResponseSchema.safeParse({
            ...acknowledgement,
            screen: { ...screen, components: { 'A101.field.name': { label: 'Wrong screen' } } },
        }).success,
    ).toBe(false);
});
