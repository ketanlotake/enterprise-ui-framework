import 'server-only';
import type { AppContext, ProductId } from '@workspace/scope';
import type { ApplicationEntryConfiguration } from '@workspace/configuration-types';
import { composeApplicationScreen } from './compose-application-screen';
import { advanceApplication } from './workflow-action';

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
    ProductUiProvider,
}: {
    context: AppContext;
    configuration: ApplicationEntryConfiguration;
    ProductUiProvider: Awaited<ReturnType<typeof loadProductUiProvider>>;
}) {
    const { title, coverageOptions, employerRequired, submitLabel } = configuration.policy;
    return (
        <ProductUiProvider
            ctx={context}
            presentation={{ title, coverageOptions, employerRequired, submitLabel }}
            initialView={composeApplicationScreen(configuration.screen)}
            transitionAction={advanceApplication.bind(null, context.tenantId, context.productId)}
        />
    );
}
