import { SCREEN_IDS } from '#workspace/screen-identities';
import { resolvePageConfiguration } from '../../../../src/composition/configuration';
import { requirePermission } from '../../../../src/access/context';
import { CustomerSearchScreen } from '@workspace/customer-search';
export default async function Page({
    params,
}: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) {
    const { tenant, product } = await params;
    const ctx = await requirePermission(tenant, product, 'customer:read');
    return (
        <CustomerSearchScreen
            ctx={ctx}
            configuration={resolvePageConfiguration(ctx, SCREEN_IDS.customers)}
        />
    );
}
