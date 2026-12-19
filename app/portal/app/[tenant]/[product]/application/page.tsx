import { requirePermission } from '../../../../src/access/context';
import { resolveApplicationEntry } from '../../../../src/composition/configuration';
import {
    ApplicationWorkflowEntry,
    loadProductUiProvider,
} from '../../../../src/composition/application-workflow-entry';
import { TenantProductLayout } from '../../../../src/composition/tenant-product-layout';
import { toBrowserContext } from '#app/configuration/scope.ts';
import { resumeApplicationServer } from '#app/data-access/server.ts';
import { ApiError } from '#app/data-access/index.ts';
import { notFound } from 'next/navigation';
import { z } from 'zod';
export default async function InsuranceApplicationPage({
    params,
    searchParams,
}: {
    params: Promise<{
        tenant: string;
        product: string;
    }>;
    searchParams: Promise<{ workflowId?: string | string[] }>;
}) {
    const { tenant, product } = await params;
    const authorizedContext = await requirePermission(tenant, product, 'application:create');
    const browserContext = toBrowserContext(authorizedContext);
    const { workflowId } = await searchParams;
    const parsed = z.uuid().safeParse(workflowId);
    if (workflowId !== undefined && !parsed.success) notFound();
    const checkpoint = parsed.success
        ? await resumeApplicationServer(authorizedContext, parsed.data).catch((error: unknown) => {
              if (error instanceof ApiError && (error.status === 404 || error.status === 403))
                  notFound();
              throw error;
          })
        : undefined;
    if (checkpoint && checkpoint.workflowId !== parsed.data) notFound();
    // Resolve only the acknowledged screen, not registration plus the destination.
    const [configuration, ProductUiProvider] = await Promise.all([
        resolveApplicationEntry(authorizedContext, checkpoint?.screenId),
        loadProductUiProvider(authorizedContext.productId),
    ]);
    return (
        <TenantProductLayout context={browserContext} brand={configuration.policy.brand}>
            <ApplicationWorkflowEntry
                context={browserContext}
                configuration={configuration}
                checkpoint={checkpoint}
                ProductUiProvider={ProductUiProvider}
            />
        </TenantProductLayout>
    );
}
