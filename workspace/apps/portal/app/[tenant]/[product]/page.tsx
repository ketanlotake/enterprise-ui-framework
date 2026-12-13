import { SCREEN_IDS } from '#workspace/screen-identities';
import { Suspense } from 'react';
import { resolvePageConfiguration } from '../../../src/composition/configuration';
import { requireContext, type AuthorizedContext } from '../../../src/access/context';
import { WorkspacePage } from '../../../src/composition/workspace-page';
import { getCustomerCountServer } from '@company/data-access/server';
import { DashboardScreen } from '@workspace/dashboard';
import { can, toBrowserContext } from '@workspace/scope';
import { measureServerStage } from '@framework/request-pipeline';
async function CustomerCount({ ctx }: { ctx: AuthorizedContext }) {
    const count = await measureServerStage('backend-customer-count', () =>
        getCustomerCountServer(ctx),
    );
    return <>{new Intl.NumberFormat(ctx.locale).format(count.count)}</>;
}
export default async function Dashboard({
    params,
}: {
    params: Promise<{ tenant: string; product: string }>;
}) {
    const { tenant, product } = await params;
    const authorized = await requireContext(tenant, product);
    const ctx = toBrowserContext(authorized);
    const count = can(authorized, 'customer:read') ? (
        <Suspense
            fallback={<span role="status">{ctx.locale === 'ja' ? '読み込み中…' : 'Loading…'}</span>}
        >
            <CustomerCount ctx={authorized} />
        </Suspense>
    ) : (
        0
    );
    return (
        <WorkspacePage ctx={ctx}>
            <DashboardScreen
                ctx={ctx}
                count={count}
                configuration={resolvePageConfiguration(authorized, SCREEN_IDS.dashboard)}
            />
        </WorkspacePage>
    );
}
