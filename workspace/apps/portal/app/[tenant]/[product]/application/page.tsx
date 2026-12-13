// Input: Route parameters containing tenant and product.
// Flow: Await parameters; authorize application creation; resolve the scoped configuration.
// Output: ApplicationComposition with the authorized context and configuration.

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
    // 1. Read the route scope supplied by Next.js.
    const { tenant, product } = await params;
    // 2. Authorize this scope before resolving or rendering application data.
    const ctx = await requirePermission(tenant, product, 'application:create');
    // 3. Pass the authorized context and resolved configuration to the client host.
    return (
        <ApplicationComposition ctx={ctx} configuration={resolveApplicationConfiguration(ctx)} />
    );
}
