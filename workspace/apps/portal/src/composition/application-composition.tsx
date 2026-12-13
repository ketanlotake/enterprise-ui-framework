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
    const Host =
        ctx.productId === 'life'
            ? (await import('./products/life')).default
            : (await import('./products/health')).default;
    return (
        <Host
            ctx={ctx}
            configuration={configuration}
            initialView={{
                screen: configuration.screen,
                view: composeApplicationScreen(configuration.screen),
            }}
            transitionAction={advanceApplication.bind(null, ctx.tenantId, ctx.productId)}
        />
    );
}
