import { beforeEach, expect, test, vi } from 'vitest';
import { type ReactElement, type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import type { AppContext } from '#app/configuration/scope.ts';
import DashboardPage from '#app/portal/app/[tenant]/[product]/page.tsx';

const mocks = vi.hoisted(() => ({ requireContext: vi.fn(), getCustomerCountServer: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('#app/portal/src/access/context.ts', () => ({ requireContext: mocks.requireContext }));
vi.mock('#app/data-access/server.ts', () => ({
    getCustomerCountServer: mocks.getCustomerCountServer,
}));
vi.mock('#app/portal/src/composition/tenant-product-layout.tsx', () => ({
    TenantProductLayout: ({ children }: { children: ReactNode }) => children,
}));
const ctx: AppContext = {
    tenantId: 'alpha',
    productId: 'life',
    userId: 'alice',
    locale: 'en',
    permissions: ['customer:read'],
};
beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireContext.mockResolvedValue(ctx);
});

async function dashboardCount() {
    const page = (await DashboardPage({
        params: Promise.resolve({ tenant: 'alpha', product: 'life' }),
    })) as ReactElement<{
        children: ReactElement<{ count: ReactElement<{ children: ReactElement }> }>;
    }>;
    const count = page.props.children.props.count;
    if (typeof count.type === 'string') return count;
    // Resolve the streamed async server child without mounting a Next server renderer.
    const child = count.props.children;
    return (child.type as (props: unknown) => Promise<ReactNode>)(child.props);
}

test('optional dashboard count failure is a local unavailable result', async () => {
    mocks.getCustomerCountServer.mockRejectedValue(new Error('upstream unavailable'));
    render(<>{await dashboardCount()}</>);
    expect(screen.getByRole('status')).toHaveTextContent('Unavailable');
    expect(mocks.requireContext).toHaveBeenCalledOnce();
    expect(mocks.getCustomerCountServer).toHaveBeenCalledOnce();
});
test('authorized dashboard count still displays its actual value', async () => {
    mocks.getCustomerCountServer.mockResolvedValue({ count: 12 });
    render(<>{await dashboardCount()}</>);
    expect(screen.getByText('12')).toBeVisible();
});
test('missing customer read permission never requests the count', async () => {
    mocks.requireContext.mockResolvedValue({ ...ctx, permissions: [] });
    render(<>{await dashboardCount()}</>);
    expect(screen.getByText('Not available')).toBeVisible();
    expect(mocks.getCustomerCountServer).not.toHaveBeenCalled();
});
