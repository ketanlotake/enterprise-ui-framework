// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse, delay } from 'msw';
import { z } from 'zod';
import { createUpstreamClient } from '#framework/http-client/server.ts';

vi.mock('server-only', () => ({}));
const url = new URL('http://localhost:8721/api/operation');
const schema = z.object({ id: z.string() });
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

test('Axios upstream keeps request-scoped headers, validates JSON and sends typed bodies', async () => {
    const requests: string[] = [];
    server.use(
        http.post(url.href, async ({ request }) => {
            requests.push(request.headers.get('X-Request-ID') ?? '');
            expect(request.headers.get('Cache-Control')).toBe('no-store');
            expect(await request.json()).toEqual({ name: 'Sample' });
            return HttpResponse.json({ id: request.headers.get('X-Request-ID') });
        }),
    );
    const call = createUpstreamClient({ global: 4, parent: 2, tenant: 2 }, 2000);
    const result = await Promise.all(
        ['a', 'b'].map((id) =>
            call('parent', 'tenant', url, schema, {
                method: 'POST',
                headers: { 'X-Request-ID': id },
                data: { name: 'Sample' },
            }),
        ),
    );
    expect(requests.sort()).toEqual(['a', 'b']);
    expect(result).toEqual([{ id: 'a' }, { id: 'b' }]);
});

test('upstream releases admission capacity on HTTP errors, invalid JSON and timeout', async () => {
    const call = createUpstreamClient({ global: 1, parent: 1, tenant: 1 }, 100);
    const read = () => call('parent', 'tenant', url, schema, { headers: {} });
    server.use(http.get(url.href, () => HttpResponse.text('private', { status: 403 })));
    await expect(read()).rejects.toMatchObject({ status: 403, message: 'Request failed' });
    server.use(http.get(url.href, () => HttpResponse.json({ id: 3 })));
    await expect(read()).rejects.toMatchObject({ status: 502, message: 'Invalid response' });
    let requests = 0;
    server.use(
        http.get(url.href, async () => {
            requests++;
            await delay(300);
            return HttpResponse.json({ id: 'late' });
        }),
    );
    const pending = read();
    await expect(read()).rejects.toMatchObject({ status: 503 });
    await expect(pending).rejects.toMatchObject({ status: 504, message: 'Upstream timeout' });
    expect(requests).toBe(1);
    server.use(http.get(url.href, () => HttpResponse.json({ id: 'recovered' })));
    await expect(read()).resolves.toEqual({ id: 'recovered' });
});

test('upstream refuses redirects instead of forwarding sensitive headers', async () => {
    server.use(
        http.get(
            url.href,
            () =>
                new HttpResponse(null, {
                    status: 302,
                    headers: { Location: 'http://localhost:8722/other' },
                }),
        ),
    );
    const call = createUpstreamClient({ global: 1, parent: 1, tenant: 1 }, 2000);
    await expect(
        call('parent', 'tenant', url, schema, { headers: { 'X-Demo-Secret': 'demo' } }),
    ).rejects.toMatchObject({ status: 302 });
});
