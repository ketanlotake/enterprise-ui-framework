import { beforeEach, expect, test, vi } from 'vitest';
import type { AppContext } from '@workspace/scope';
import { requirePermission, resolveAuthorizedContext } from '../apps/portal/src/access/context';
import { defineApi } from '../apps/portal/src/api/bff';

const mocks = vi.hoisted(() => ({
    getUser: vi.fn(),
    getContext: vi.fn(),
    sameOrigin: vi.fn(),
}));
vi.mock('server-only', () => ({}));
vi.mock('../apps/portal/src/access/session', () => ({
    getUser: mocks.getUser,
    sameOrigin: mocks.sameOrigin,
}));
vi.mock('@company/data-access/server', () => ({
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
    await expect(requirePermission('alpha', 'life', 'customer:read')).resolves.toEqual(context);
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
    await expect(resolveAuthorizedContext('unknown', 'life')).rejects.toMatchObject({
        status: 404,
    });
    expect(mocks.getUser).not.toHaveBeenCalled();
    mocks.getContext.mockResolvedValue({ ...context, userId: 'bob' });
    await expect(resolveAuthorizedContext('alpha', 'life')).rejects.toMatchObject({
        status: 403,
    });
    mocks.getContext.mockResolvedValue(context);
    await expect(requirePermission('alpha', 'life', 'application:create')).rejects.toThrow(
        'notFound',
    );
    mocks.getUser.mockResolvedValue(null);
    await expect(resolveAuthorizedContext('alpha', 'life')).rejects.toMatchObject({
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
