// @vitest-environment node
import { beforeEach, expect, test, vi } from 'vitest';
import type { ApplicationTransition } from '#app/data-access/index.ts';

vi.mock('server-only', () => ({}));
const mocks = vi.hoisted(() => ({ transition: vi.fn(), checks: vi.fn() }));
vi.mock('#app/data-access/server.ts', () => ({
    createApplicationServer: vi.fn(),
    getCustomersServer: vi.fn(),
    transitionApplicationServer: mocks.transition,
}));
vi.mock('#app/configuration/index.ts', async (load) => {
    const actual = await load<typeof import('#app/configuration/index.ts')>();
    mocks.checks.mockImplementation(actual.resolveStageChecks);
    return { ...actual, resolveStageChecks: mocks.checks };
});
const { processService } = await import('#app/portal/src/api/services.ts');
const { createRequestContext } = await import('#framework/request-pipeline/index.ts');

const context = createRequestContext(
    {
        tenantId: 'beta',
        productId: 'health',
        userId: 'alice',
        locale: 'en',
        permissions: ['application:create'],
    } as const,
    'r-1',
);
const data = {
    name: 'Customer',
    email: 'customer@example.test',
    address: 'Tokyo',
    insuredPersonName: 'Insured',
    agentCode: 'AG001',
    coverage: 'premium',
    employer: 'Example Inc',
    payment: 'annual',
} as const;
const next = (extra: Partial<ApplicationTransition> = {}): ApplicationTransition => ({
    workflowId: '36a18302-2be2-4d3e-99d3-7a0b62f07c15',
    version: 0,
    action: 'NEXT',
    data,
    ...extra,
});

beforeEach(() => {
    mocks.transition.mockReset().mockResolvedValue({ ok: true });
    mocks.checks.mockClear();
});

test('NEXT loads registration rules once, validates, then picks the destination', async () => {
    await processService.executionDomain(context, { processId: 'application', transition: next() });
    expect(mocks.checks).toHaveBeenCalledOnce();
    expect(mocks.transition).toHaveBeenCalledWith(
        context,
        expect.objectContaining({ action: 'NEXT', requestedScreenId: 'A102' }),
    );
});

test('a different browser destination or invalid data is rejected before the write', async () => {
    await expect(
        processService.executionDomain(context, {
            processId: 'application',
            transition: next({ requestedScreenId: 'A103' }),
        }),
    ).rejects.toMatchObject({ status: 400 });
    // delta-12/life limits the contract currency to USD, AUD or JPY.
    const delta = createRequestContext({ ...context, tenantId: 'delta-12', productId: 'life' });
    const invalid = { ...data, lifeDesign: { currency: 'EUR' } } as ApplicationTransition['data'];
    await expect(
        processService.executionDomain(delta, {
            processId: 'application',
            transition: next({ data: invalid }),
        }),
    ).rejects.toMatchObject({ status: 400 });
    expect(mocks.transition).not.toHaveBeenCalled();
});
