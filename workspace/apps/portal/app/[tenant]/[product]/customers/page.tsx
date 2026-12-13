// Input: Tenant and product route parameters.
// Flow: Await route scope; require customer-read permission; resolve customer screen configuration.
// Output: CustomerSearchScreen with authorized context and configuration.

import { SCREEN_IDS } from '#workspace/screen-identities';
import { resolvePageConfiguration } from '../../../../src/configuration';
import { requirePermission } from '../../../../src/context';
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
