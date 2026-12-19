import { requirePermission } from '../../../../src/access/context';
import { resolveApplicationEntry } from '../../../../src/composition/configuration';
import { ApplicationWorkflowEntry } from '../../../../src/composition/application-workflow-entry';
import { TenantProductLayout } from '../../../../src/composition/tenant-product-layout';
import { toBrowserContext } from '@workspace/scope';
export default async function InsuranceApplicationPage({
    params,
}: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) {
    const { tenant, product } = await params;
    const authorizedContext = await requirePermission(tenant, product, 'application:create');
    const configuration = await resolveApplicationEntry(authorizedContext);
    const browserContext = toBrowserContext(authorizedContext);
    return (
        <TenantProductLayout context={browserContext} brand={configuration.policy.brand}>
            <ApplicationWorkflowEntry context={browserContext} configuration={configuration} />
        </TenantProductLayout>
    );
}
