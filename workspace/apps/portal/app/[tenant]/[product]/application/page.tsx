import { requirePermission } from '../../../../src/context';
import { resolveApplicationConfiguration } from '../../../../src/configuration';
import { ApplicationComposition } from '../../../../src/application-composition';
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
