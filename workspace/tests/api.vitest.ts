import { afterAll, afterEach, beforeAll, expect, test } from 'vitest';
import { setupServer } from 'msw/node';
import { http, HttpResponse } from 'msw';
import {
    readResponse,
    customersSchema,
    workflowViewAcknowledgementSchema,
    workflowAcknowledgementSchema,
    workflowResumeSchema,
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
test('resume contract rejects inconsistent committed position and receipt', () => {
    const checkpoint = {
        workflowId: '36a18302-2be2-4d3e-99d3-7a0b62f07c15',
        version: 1,
        screenId: 'A102',
        step: 'confirmation',
        receiptId: null,
        data: {
            name: 'Sample',
            email: 'sample@example.test',
            address: 'Tokyo',
            insuredPersonName: 'Sample',
            agentCode: 'AG01',
            coverage: 'standard',
            payment: 'monthly',
        },
    };
    expect(workflowResumeSchema.safeParse(checkpoint).success).toBe(true);
    expect(workflowResumeSchema.safeParse({ ...checkpoint, screenId: 'A103' }).success).toBe(false);
    expect(workflowResumeSchema.safeParse({ ...checkpoint, receiptId: 'receipt' }).success).toBe(
        false,
    );
    expect(
        workflowResumeSchema.safeParse({
            ...checkpoint,
            screenId: 'A103',
            step: 'completion',
            receiptId: 'receipt',
        }).success,
    ).toBe(true);
    expect(
        workflowResumeSchema.safeParse({
            ...checkpoint,
            screenId: 'A102',
            step: 'details',
            receiptId: 'receipt',
        }).success,
    ).toBe(true);
});
