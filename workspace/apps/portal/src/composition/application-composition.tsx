import 'server-only';
import type { WorkflowResume } from '@company/data-access';
import type { AppContext, ProductId } from '@workspace/scope';
import type { ApplicationEntryConfiguration } from '@workspace/configuration-types';
import { composeApplicationScreen } from './compose-application-screen';
import { advanceApplication } from './workflow-action';

const productProviders = {
    life: () => import('./products/life'),
    health: () => import('./products/health'),
} satisfies Record<ProductId, () => Promise<{ default: typeof import('./products/life').default }>>;

export async function ApplicationComposition({
    ctx,
    configuration,
    resume,
}: {
    ctx: AppContext;
    configuration: ApplicationEntryConfiguration;
    resume?: WorkflowResume;
}) {
    const ProductUiProvider = (await productProviders[ctx.productId]()).default;
    const { title, coverageOptions, employerRequired, submitLabel } = configuration.policy;
    return (
        <ProductUiProvider
            ctx={ctx}
            presentation={{ title, coverageOptions, employerRequired, submitLabel }}
            initialView={composeApplicationScreen(
                configuration.screen,
                resume?.data.payment,
                resume?.receiptId,
            )}
            resume={resume}
            transitionAction={advanceApplication.bind(null, ctx.tenantId, ctx.productId)}
        />
    );
}
