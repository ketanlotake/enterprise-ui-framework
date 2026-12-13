import { requirePermission } from '../../../../src/access/context';
import { resolveApplicationConfiguration } from '../../../../src/composition/configuration';
import { ApplicationComposition } from '../../../../src/composition/application-composition';
export default async function Page({
    params,
}: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
}) {
    const { tenant, product } = await params;
    const ctx = await requirePermission(tenant, product, 'application:create');
    return (
        <ApplicationComposition ctx={ctx} configuration={resolveApplicationConfiguration(ctx)} />
    );
}
