// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse, delay } from 'msw';
import { z } from 'zod';
import { defineEndpoint } from '#framework/http-client/browser.ts';
import { SESSION_EXPIRED_EVENT } from '#framework/contracts/index.ts';
import {
    getCustomers,
    customersSchema,
    applicationViewAcknowledgementSchema,
    applicationAcknowledgementSchema,
    applicationTransitionSchema,
    applicationCheckpointSchema,
    applicationViewCheckpointSchema,
} from '#app/data-access/index.ts';

const origin = 'http://localhost:3000';
const url = new URL('/api/alpha/life/customers', origin).href;
const scope = { tenantId: 'alpha', productId: 'life' as const };
const customer = { id: '1', name: 'Sample', email: 'sample@example.test' };
const server = setupServer(http.get(url, () => HttpResponse.json([customer])));
beforeAll(() => {
    // Node's fetch requires a matching native AbortSignal; jsdom's realm has a different one.
    // Mock only the browser location and event target; Axios and Fetch remain real.
    vi.stubGlobal('window', Object.assign(new EventTarget(), { location: new URL(origin) }));
    server.listen({ onUnhandledRequest: 'error' });
});
afterEach(() => server.resetHandlers());
afterAll(() => {
    server.close();
    vi.unstubAllGlobals();
});

test('Axios validates scoped API payload and preserves no-store and same-origin credentials', async () => {
    server.use(
        http.get(url, ({ request }) => {
            expect(request.cache).toBe('no-store');
            expect(request.credentials).toBe('same-origin');
            return HttpResponse.json([customer]);
        }),
    );
    expect(await getCustomers(scope)).toEqual([customer]);
});

test('rejects malformed API payload and malformed JSON', async () => {
    server.use(http.get(url, () => HttpResponse.json([{ id: 5 }])));
    await expect(getCustomers(scope)).rejects.toMatchObject({
        status: 502,
        message: 'Invalid response',
    });
    server.use(
        http.get(url, () =>
            HttpResponse.text('{', { headers: { 'Content-Type': 'application/json' } }),
        ),
    );
    await expect(getCustomers(scope)).rejects.toMatchObject({
        status: 502,
        message: 'Invalid response',
    });
});

test('preserves HTTP error status without exposing the response body', async () => {
    server.use(http.get(url, () => HttpResponse.text('private upstream detail', { status: 403 })));
    await expect(getCustomers(scope)).rejects.toMatchObject({
        status: 403,
        message: 'Request failed',
    });
});

test('emits the existing session expiry event on unauthorized responses', async () => {
    const expire = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, expire);
    try {
        server.use(http.get(url, () => new HttpResponse(null, { status: 401 })));
        await expect(getCustomers(scope)).rejects.toMatchObject({ status: 401 });
        expect(expire).toHaveBeenCalledTimes(1);
    } finally {
        window.removeEventListener(SESSION_EXPIRED_EVENT, expire);
    }
});

test('typed endpoint validates the request and maps a POST body without retrying', async () => {
    const input = z.object({ name: z.string().min(1) });
    const api = defineEndpoint({
        method: 'POST',
        path: () => '/api/mock',
        request: input,
        body: ({ name }) => ({ full_name: name }),
        response: z.object({ accepted: z.boolean() }),
    });
    let calls = 0;
    server.use(
        http.post(new URL('/api/mock', origin).href, async ({ request }) => {
            calls++;
            expect(await request.json()).toEqual({ full_name: 'Sample' });
            return HttpResponse.json({ accepted: true });
        }),
    );
    await expect(api({ name: '' })).rejects.toBeDefined();
    expect(calls).toBe(0);
    expect(await api({ name: 'Sample' })).toEqual({ accepted: true });
    expect(calls).toBe(1);
    server.use(
        http.post(new URL('/api/mock', origin).href, () => {
            calls++;
            return new HttpResponse(null, { status: 503 });
        }),
    );
    await expect(api({ name: 'Sample' })).rejects.toMatchObject({ status: 503 });
    expect(calls).toBe(2);
});

test('rejects endpoint paths outside the scoped API and aborts caller-cancelled reads', async () => {
    const invalid = defineEndpoint({
        method: 'GET',
        path: () => '/api/../login',
        request: z.undefined(),
        response: customersSchema,
    });
    await expect(invalid(undefined)).rejects.toThrow('Invalid API path');
    server.use(
        http.get(url, async () => {
            await delay(200);
            return HttpResponse.json([customer]);
        }),
    );
    const controller = new AbortController();
    const request = getCustomers(scope, controller.signal);
    controller.abort();
    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
});

test('view response acknowledgement contains no standalone screen configuration', () => {
    const acknowledgement = {
        workflowId: '36a18302-2be2-4d3e-99d3-7a0b62f07c15',
        version: 1,
        screenId: 'A102',
        receiptId: null,
    };
    expect(applicationViewAcknowledgementSchema.safeParse(acknowledgement).success).toBe(true);
    expect(
        applicationViewAcknowledgementSchema.safeParse({ ...acknowledgement, screen: {} }).success,
    ).toBe(false);
    expect(
        applicationViewAcknowledgementSchema.safeParse({ ...acknowledgement, payment: 'monthly' })
            .success,
    ).toBe(false);
    expect(
        applicationViewAcknowledgementSchema.safeParse({ ...acknowledgement, screenId: 'unknown' })
            .success,
    ).toBe(false);
    expect(
        applicationAcknowledgementSchema.safeParse({ ...acknowledgement, payment: 'monthly' })
            .success,
    ).toBe(true);
    expect(
        applicationAcknowledgementSchema.safeParse({
            ...acknowledgement,
            payment: 'monthly',
            screen: {},
        }).success,
    ).toBe(false);
});

test('screen event destination is optional and must name a known application screen', () => {
    const request = {
        workflowId: '36a18302-2be2-4d3e-99d3-7a0b62f07c15',
        version: 1,
        action: 'BACK',
    };
    expect(applicationTransitionSchema.parse(request)).not.toHaveProperty('requestedScreenId');
    expect(
        applicationTransitionSchema.parse({ ...request, requestedScreenId: 'A101' })
            .requestedScreenId,
    ).toBe('A101');
    expect(
        applicationTransitionSchema.safeParse({ ...request, requestedScreenId: 'A105' }).success,
    ).toBe(false);
});

test('persisted checkpoint requires saved model and consistent position, payment and receipt', () => {
    const model = {
        name: 'Saved',
        email: 'saved@example.test',
        address: 'Tokyo',
        insuredPersonName: 'Insured',
        agentCode: 'AG001',
        coverage: 'premium',
        payment: 'annual',
    };
    const metadata = {
        workflowId: '36a18302-2be2-4d3e-99d3-7a0b62f07c15',
        version: 2,
        screenId: 'A101',
        receiptId: null,
    };
    expect(
        applicationCheckpointSchema.safeParse({ ...metadata, payment: 'annual', model }).success,
    ).toBe(true);
    expect(
        applicationCheckpointSchema.safeParse({ ...metadata, payment: 'monthly', model }).success,
    ).toBe(false);
    expect(
        applicationCheckpointSchema.safeParse({
            ...metadata,
            payment: 'annual',
            model,
            screenId: 'A103',
        }).success,
    ).toBe(false);
    expect(
        applicationCheckpointSchema.safeParse({
            ...metadata,
            payment: 'annual',
            model,
            receiptId: 'receipt',
        }).success,
    ).toBe(false);
    const review = { ...metadata, screenId: 'A102', model };
    expect(applicationCheckpointSchema.safeParse(review).success).toBe(false);
    const completion = { ...review, screenId: 'A103', payment: model.payment };
    expect(applicationCheckpointSchema.safeParse({ ...completion, receiptId: '   ' }).success).toBe(
        false,
    );
    expect(
        applicationCheckpointSchema.safeParse({ ...completion, receiptId: 'receipt' }).success,
    ).toBe(true);
    expect(applicationViewCheckpointSchema.safeParse({ ...metadata, model }).success).toBe(true);
    expect(applicationViewCheckpointSchema.safeParse(metadata).success).toBe(false);
});

test('next-screen lists in a step response are schema-checked', async () => {
    const { applicationNextSchema } = await import('#app/data-access/index.ts');
    const valid = { BACK: [{ when: 'submitted', to: 'A103' }, { to: 'A101' }] };
    expect(applicationNextSchema.parse(valid)).toEqual(valid);
    for (const invalid of [
        { BACK: [] }, // empty list
        { BACK: [{ when: 'submitted', to: 'A103' }] }, // no unconditional default
        { BACK: [{ to: 'Z999' }] }, // unknown screen
        { back: [{ to: 'A101' }] }, // not an action name
        { BACK: [{ to: 'A101', extra: true }] }, // unknown property
    ])
        expect(applicationNextSchema.safeParse(invalid).success).toBe(false);
});
