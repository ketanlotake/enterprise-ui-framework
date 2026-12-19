import { beforeEach, expect, test, vi } from 'vitest';
import type { AppContext } from '#app/configuration/scope.ts';
import { requirePermission, resolveAuthorizedContext } from '#app/portal/src/access/context.ts';
import { defineApi } from '#app/portal/src/api/bff.ts';

const mocks = vi.hoisted(() => ({
    getUser: vi.fn(),
    getContext: vi.fn(),
    sameOrigin: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('#app/portal/src/access/session.ts', () => ({
    getUser: mocks.getUser,
    sameOrigin: mocks.sameOrigin,
}));
vi.mock('#app/data-access/server.ts', () => ({
    getContext: mocks.getContext,
}));
vi.mock('next/navigation', () => ({
    notFound: () => {
        throw new Error('notFound');
    },
    redirect: () => {
        throw new Error('redirect');
    },
}));

const context: AppContext = {
    tenantId: 'alpha',
    productId: 'life',
    userId: 'alice',
    locale: 'en',
    permissions: ['customer:read'],
};

beforeEach(() => {
    vi.resetAllMocks();
    mocks.getUser.mockResolvedValue('alice');
    mocks.getContext.mockResolvedValue(context);
    mocks.sameOrigin.mockReturnValue(true);
});

test('page and API independently resolve access through the same verified contract', async () => {
    // A page gets the same single frozen request context an API route gets, with its request id.
    const page = await requirePermission('alpha', 'life', 'customer:read');
    expect(page).toEqual({ ...context, requestId: expect.any(String) });
    expect(Object.isFrozen(page)).toBe(true);
    expect(mocks.getContext).toHaveBeenNthCalledWith(1, {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        requestId: page.requestId,
    });
    const api = defineApi({
        permission: 'customer:read',
        parse: async () => undefined,
        execute: async (ctx) => ({ userId: ctx.userId }),
    });
    const response = await api(new Request('http://localhost/api/alpha/life/customers'), {
        params: Promise.resolve({ tenant: 'alpha', product: 'life' }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ userId: 'alice' });
    expect(mocks.getUser).toHaveBeenCalledTimes(2);
    expect(mocks.getContext).toHaveBeenCalledTimes(2);
    expect(mocks.getContext).toHaveBeenNthCalledWith(2, {
        tenantId: 'alpha',
        productId: 'life',
        userId: 'alice',
        requestId: response.headers.get('X-Request-ID'),
    });
});

test('scope and identity mismatches fail before protected work', async () => {
    await expect(resolveAuthorizedContext('unknown', 'life', 'r-1')).rejects.toMatchObject({
        status: 404,
    });
    expect(mocks.getUser).not.toHaveBeenCalled();
    mocks.getContext.mockResolvedValue({ ...context, userId: 'bob' });
    await expect(resolveAuthorizedContext('alpha', 'life', 'r-1')).rejects.toMatchObject({
        status: 403,
    });
    mocks.getContext.mockResolvedValue(context);
    await expect(requirePermission('alpha', 'life', 'application:create')).rejects.toThrow(
        'notFound',
    );
    mocks.getUser.mockResolvedValue(null);
    await expect(resolveAuthorizedContext('alpha', 'life', 'r-1')).rejects.toMatchObject({
        status: 401,
    });
});

test('API denies untrusted writes before resolving access or parsing input', async () => {
    mocks.sameOrigin.mockReturnValue(false);
    const parse = vi.fn(async () => undefined);
    const execute = vi.fn(async () => ({ id: 'receipt' }));
    const api = defineApi({
        permission: 'application:create',
        requireOrigin: true,
        parse,
        execute,
    });
    const response = await api(
        new Request('http://localhost/api/alpha/life/applications', { method: 'POST' }),
        { params: Promise.resolve({ tenant: 'alpha', product: 'life' }) },
    );
    expect(response.status).toBe(403);
    expect(mocks.getContext).not.toHaveBeenCalled();
    expect(parse).not.toHaveBeenCalled();
    expect(execute).not.toHaveBeenCalled();
});
