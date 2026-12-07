import type { ReactNode } from 'react';
import { requireContext } from '../../../src/context';
import { PlatformProviders } from '@company/platform-shell';
import { brands } from '@company/tenants/brands';
export default async function Layout({ children, params }: {
    children: ReactNode;
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) { const { tenant, product } = await params; const ctx = await requireContext(tenant, product); return <PlatformProviders key={`${ctx.tenantId}:${ctx.productId}:${ctx.userId}`} ctx={ctx} brand={brands[ctx.tenantId]}>{children}</PlatformProviders>; }
