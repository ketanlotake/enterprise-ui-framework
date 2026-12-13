import { afterAll, afterEach, beforeAll, expect, test } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { ApiError, readResponse, customersSchema } from '@company/data-access';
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
    } satisfies Partial<ApiError>);
});
