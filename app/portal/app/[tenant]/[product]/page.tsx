import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { Suspense } from 'react';
import { resolvePageConfiguration } from '../../../src/composition/configuration';
import { requireContext, type AuthorizedContext } from '../../../src/access/context';
import { TenantProductLayout } from '../../../src/composition/tenant-product-layout';
import { getCustomerCountServer } from '#app/data-access/server.ts';
import { DashboardScreen } from '#app/screens/home/A104-dashboard/client/screen.tsx';
import { can, toBrowserContext } from '#app/configuration/scope.ts';
import { measureServerStage } from '#framework/request-pipeline/index.ts';
async function CustomerCount({ context }: { context: AuthorizedContext }) {
    const count = await measureServerStage('backend-customer-count', () =>
        getCustomerCountServer(context),
    ).catch(() => undefined);
    if (!count) return <span role="status">Unavailable — reload to retry.</span>;
    return <>{count.count}</>;
}
export default async function DashboardPage({
    params,
}: {
    params: Promise<{ tenant: string; product: string }>;
}) {
    const { tenant, product } = await params;
    const authorizedContext = await requireContext(tenant, product);
    const browserContext = toBrowserContext(authorizedContext);
    const customerCount = can(authorizedContext, 'customer:read') ? (
        <Suspense fallback={<span role="status">Loading…</span>}>
            <CustomerCount context={authorizedContext} />
        </Suspense>
    ) : (
        <span>Not available</span>
    );
    return (
        <TenantProductLayout context={browserContext}>
            <DashboardScreen
                ctx={browserContext}
                count={customerCount}
                configuration={await resolvePageConfiguration(
                    authorizedContext,
                    SCREEN_IDS.dashboard,
                )}
            />
        </TenantProductLayout>
    );
}
