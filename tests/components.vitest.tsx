import { test, expect } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppButton } from '@company/design-system';
import { resolveSlot } from '@company/screen-engine';
import { lifeHost } from '../apps/portal/src/variants/life';
import { healthHost } from '../apps/portal/src/variants/health';
import { TENANTS, PRODUCTS } from '@company/platform-context';
test('accessible design-system button', () => { render(<AppButton>Continue</AppButton>); expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled(); });
for (const tenantId of TENANTS) for (const productId of PRODUCTS) {
    test(`${tenantId}/${productId} component and schema resolve together`, () => {
        const host = productId === 'life' ? lifeHost : healthHost;
        const ctx = { tenantId, productId };
        const variant = resolveSlot(host.slot, ctx);
        expect(variant).toBe(resolveSlot(host.slot, ctx));
        expect(Boolean(variant.Extra)).toBe(tenantId === 'beta');
        const body = { name: 'Example', email: 'a@example.test', address: 'Tokyo', insuredPersonName: 'Insured', agentCode: 'AG01', coverage: productId === 'life' ? '10m' : 'premium', payment: 'monthly', employer: 'Example' };
        expect(variant.schema.safeParse(body).success).toBe(true);
        expect(variant.schema.safeParse({ ...body, coverage: 'invalid' }).success).toBe(false);
        expect(variant.schema.safeParse({ ...body, employer: '' }).success).toBe(tenantId !== 'beta');
    });
}

test('two mounted screens do not share mutable form state', () => {
    const Host = lifeHost.ProductHost;
    const ctx = { tenantId: 'alpha', productId: 'life', userId: 'alice', locale: 'en', permissions: ['application:create'] } as const;
    const workspace = { ...ctx, permissions: [...ctx.permissions] };
    const query = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={query}><div data-testid="a"><Host ctx={workspace}/></div><div data-testid="b"><Host ctx={workspace}/></div></QueryClientProvider>);
    const a = within(screen.getByTestId('a')).getByLabel('Full name');
    const b = within(screen.getByTestId('b')).getByLabel('Full name');
    fireEvent.change(a, { target: { value: 'Independent name' } });
    expect(a).toHaveValue('Independent name');
    expect(b).toHaveValue('');
});
