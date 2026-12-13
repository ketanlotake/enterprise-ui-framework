import type { ReactNode } from 'react';
import { scopeKey } from '@company/platform-context';
import { requireContext } from '../../../src/access/context';
import { PlatformProviders } from '@company/platform-shell';
import { getBrand } from '@company/tenants/brands';
export default async function Layout({
    children,
    params,
}: {
    children: ReactNode;
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) {
    const { tenant, product } = await params;
    const ctx = await requireContext(tenant, product);
    return (
        <PlatformProviders
            key={JSON.stringify(scopeKey(ctx))}
            ctx={ctx}
            brand={getBrand(ctx.tenantId, ctx.productId)}
        >
            {children}
        </PlatformProviders>
    );
}
