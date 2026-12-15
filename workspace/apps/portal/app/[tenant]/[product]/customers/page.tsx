import { SCREEN_IDS } from '#workspace/screen-identities';
import { resolvePageConfiguration } from '../../../../src/composition/configuration';
import { requirePermission } from '../../../../src/access/context';
import { WorkspacePage } from '../../../../src/composition/workspace-page';
import { CustomerSearchScreen } from '@workspace/customer-search';
import { toBrowserContext } from '@workspace/scope';
export default async function Page({
    params,
}: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) {
    const { tenant, product } = await params;
    const authorized = await requirePermission(tenant, product, 'customer:read');
    const ctx = toBrowserContext(authorized);
    return (
        <WorkspacePage ctx={ctx}>
            <CustomerSearchScreen
                ctx={ctx}
                configuration={await resolvePageConfiguration(authorized, SCREEN_IDS.customers)}
            />
        </WorkspacePage>
    );
}
