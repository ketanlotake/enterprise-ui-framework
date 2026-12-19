import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { resolvePageConfiguration } from '../../../../src/composition/configuration';
import { requirePermission } from '../../../../src/access/context';
import { TenantProductLayout } from '../../../../src/composition/tenant-product-layout';
import { CustomerSearchScreen } from '#app/screens/customer/A105-customer-search/client/screen.tsx';
import { toBrowserContext } from '#app/configuration/scope.ts';
export default async function CustomerSearchPage({
    params,
}: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) {
    const { tenant, product } = await params;
    const authorizedContext = await requirePermission(tenant, product, 'customer:read');
    const browserContext = toBrowserContext(authorizedContext);
    return (
        <TenantProductLayout context={browserContext}>
            <CustomerSearchScreen
                ctx={browserContext}
                configuration={await resolvePageConfiguration(
                    authorizedContext,
                    SCREEN_IDS.customers,
                )}
            />
        </TenantProductLayout>
    );
}
