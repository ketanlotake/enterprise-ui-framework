import { resolvePageConfiguration } from '../../../src/configuration';
import { requireContext } from '../../../src/context';
import { getCustomerCountServer } from '@company/data-access/server';
import { DashboardScreen } from '@workspace/dashboard';
import { can } from '@company/platform-context';
export default async function Dashboard({ params }: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) { const { tenant, product } = await params; const ctx = await requireContext(tenant, product); const count = can(ctx, 'customer:read') ? (await getCustomerCountServer(ctx)).count : 0; return <DashboardScreen ctx={ctx} count={count} configuration={resolvePageConfiguration(ctx,'A104')}/>; }
