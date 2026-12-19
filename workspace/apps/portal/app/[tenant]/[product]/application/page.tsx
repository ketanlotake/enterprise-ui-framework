import { requirePermission } from '../../../../src/access/context';
import { resolveApplicationConfiguration } from '../../../../src/composition/configuration';
import { ApplicationComposition } from '../../../../src/composition/application-composition';
import { WorkspacePage } from '../../../../src/composition/workspace-page';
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
    const authorized = await requirePermission(tenant, product, 'application:create');
    const configuration = resolveApplicationConfiguration(authorized);
    const ctx = toBrowserContext(authorized);
    return (
        <WorkspacePage ctx={ctx} brand={configuration.policy.brand}>
            <ApplicationComposition ctx={ctx} configuration={configuration} />
        </WorkspacePage>
    );
}
