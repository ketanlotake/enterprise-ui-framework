import 'server-only';
import type { AppContext, ProductId } from '@workspace/scope';
import type { ApplicationEntryConfiguration } from '@workspace/configuration-types';
import { composeApplicationScreen } from './compose-application-screen';
import { advanceApplication } from './workflow-action';

const productProviders = {
    life: () => import('./products/life'),
    health: () => import('./products/health'),
} satisfies Record<ProductId, () => Promise<{ default: typeof import('./products/life').default }>>;

export async function ApplicationWorkflowEntry({
    context,
    configuration,
}: {
    context: AppContext;
    configuration: ApplicationEntryConfiguration;
}) {
    const ProductUiProvider = (await productProviders[context.productId]()).default;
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
