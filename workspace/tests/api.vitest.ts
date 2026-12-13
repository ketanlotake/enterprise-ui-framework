// Input: Mocked customer API responses and response schemas.
// Flow: Send valid and malformed payloads through the API response parser.
// Output: Assertions for accepted and rejected responses.

import { afterAll, afterEach, beforeAll, expect, test } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import { readResponse, customersSchema } from '@company/data-access';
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
    await expect(readResponse(await fetch(url), customersSchema)).rejects.toThrow();
});
