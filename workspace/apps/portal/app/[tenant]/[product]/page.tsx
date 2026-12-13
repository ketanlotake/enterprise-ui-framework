// Input: Tenant and product route parameters.
// Flow: Resolve context; conditionally fetch customer count; resolve dashboard configuration.
// Output: DashboardScreen with permitted count content and configuration.

import { SCREEN_IDS } from '#workspace/screen-identities';
import { Suspense } from 'react';
import { resolvePageConfiguration } from '../../../src/configuration';
import { requireContext } from '../../../src/context';
import { getCustomerCountServer } from '@company/data-access/server';
import { DashboardScreen } from '@workspace/dashboard';
import { can, type AppContext } from '@workspace/scope';
import { measureServerStage } from '@framework/request-pipeline';
async function CustomerCount({ ctx }: { ctx: AppContext }) {
    const count = await measureServerStage('backend-customer-count', () =>
        getCustomerCountServer(ctx),
    );
    return <>{count.count}</>;
}
export default async function Dashboard({
    params,
}: {
    params: Promise<{ tenant: string; product: string }>;
}) {
    const { tenant, product } = await params;
    const ctx = await requireContext(tenant, product);
    const count = can(ctx, 'customer:read') ? (
        <Suspense fallback={<span role="status">Loading…</span>}>
            <CustomerCount ctx={ctx} />
        </Suspense>
    ) : (
        0
    );
    return (
        <DashboardScreen
            ctx={ctx}
            count={count}
            configuration={resolvePageConfiguration(ctx, SCREEN_IDS.dashboard)}
        />
    );
}
