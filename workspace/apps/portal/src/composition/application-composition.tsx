import 'server-only';
import type { AppContext } from '@workspace/scope';
import type { ApplicationEntryConfiguration } from '@workspace/configuration-types';
import { composeApplicationScreen } from './compose-application-screen';
import { advanceApplication } from './workflow-action';

export async function ApplicationComposition({
    ctx,
    configuration,
}: {
    ctx: AppContext;
    configuration: ApplicationEntryConfiguration;
}) {
    const ProductUiProvider =
        ctx.productId === 'life'
            ? (await import('./products/life')).default
            : (await import('./products/health')).default;
    const { title, coverageOptions, employerRequired, submitLabel } = configuration.policy;
    return (
        <ProductUiProvider
            ctx={ctx}
            presentation={{ title, coverageOptions, employerRequired, submitLabel }}
            initialView={composeApplicationScreen(configuration.screen)}
            transitionAction={advanceApplication.bind(null, ctx.tenantId, ctx.productId)}
        />
    );
}
