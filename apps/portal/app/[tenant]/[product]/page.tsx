import { requireContext } from '../../../src/context';
import { getCustomerCountServer } from '@company/data-access/server';
import { PageTemplate, FormSection } from '@company/screen-templates';
import { can } from '@company/platform-context';
export default async function Dashboard({ params }: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) { const { tenant, product } = await params; const ctx = await requireContext(tenant, product); const count = can(ctx, 'customer:read') ? (await getCustomerCountServer(ctx)).count : 0; return <PageTemplate title="Dashboard"><FormSection title="Current workspace"><p>Tenant: {ctx.tenantId} · Product: {ctx.productId}</p><p>Customer count: {count}</p><p>Permissions: {ctx.permissions.join(', ')}</p></FormSection></PageTemplate>; }
