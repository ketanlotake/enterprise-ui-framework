import 'server-only';
import type { AppContext, ProductId } from '#app/configuration/scope.ts';
import type { WorkflowCheckpoint } from '#app/data-access/index.ts';
import type { ApplicationEntryConfiguration } from '#app/configuration/snapshot.ts';
import { composeApplicationScreen } from '#app/processes/application/client/entries.server.tsx';
import { advanceApplication } from './workflow-action';
import { screenNext } from '#app/processes/application/definition/rules.ts';

const productProviders = {
    life: () => import('./products/life'),
    health: () => import('./products/health'),
} satisfies Record<ProductId, () => Promise<{ default: typeof import('./products/life').default }>>;

/** Load only the selected product's UI module after authorization. */
export async function loadProductUiProvider(productId: ProductId) {
    return (await productProviders[productId]()).default;
}

/** Compose the resolved screen and its selected product binding. */
export function ApplicationWorkflowEntry({
    context,
    configuration,
    checkpoint,
    ProductUiProvider,
}: {
    context: AppContext;
    configuration: ApplicationEntryConfiguration;
    checkpoint?: WorkflowCheckpoint;
    ProductUiProvider: Awaited<ReturnType<typeof loadProductUiProvider>>;
}) {
    const { title, coverageOptions, employerRequired, submitLabel } = configuration.policy;
    return (
        <ProductUiProvider
            ctx={context}
            presentation={{ title, coverageOptions, employerRequired, submitLabel }}
            initialCheckpoint={
                checkpoint && {
                    workflowId: checkpoint.workflowId,
                    version: checkpoint.version,
                    screenId: checkpoint.screenId,
                    receiptId: checkpoint.receiptId,
                    model: checkpoint.model,
                }
            }
            processDefinition={configuration.processDefinition}
            next={screenNext(configuration.screen.screenActions)}
            initialView={composeApplicationScreen(configuration.screen)}
            transitionAction={advanceApplication.bind(null, context.tenantId, context.productId)}
        />
    );
}
