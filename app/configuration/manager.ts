import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './catalogue/index.ts';
import { resolvePolicy, type EffectivePolicy } from './catalogue/policy.ts';
import { resolveScreenChecks, resolveScreenConfiguration } from './catalogue/screen-resolver.ts';
import { resolveApplicationProcess } from './catalogue/process-resolver.ts';
import { processScreen } from '#app/processes/application/definition/process.ts';
import type { TemplateScreenId } from './catalogue/contracts.ts';
import {
    APPLICATION_SCREEN_IDS,
    type ApplicationScreenId,
} from '#app/screens/catalogue/identities.ts';
import type {
    ApplicationEntryConfiguration,
    ActiveScreenConfiguration,
    ConfigurationScope,
    PageConfiguration,
} from './snapshot.ts';
export type { EffectivePolicy };

export function resolveTenantPolicy(tenantId: TenantId, productId: ProductId) {
    if (!supportsScope(tenantId, productId)) throw Error('Unknown tenant or product');
    return resolvePolicy(tenantCatalogue, tenantId, productId, tenantPath(tenantId));
}
/** Resolve only the requested page; never retain the result across requests. */
export async function resolvePageConfiguration(
    scope: ConfigurationScope,
    screenId: TemplateScreenId,
): Promise<PageConfiguration> {
    const { tenantId, productId } = scope;
    const screen = await resolveScreenConfiguration(scope, screenId);
    return Object.freeze({ ...screen, scope: Object.freeze({ tenantId, productId }) });
}
export async function resolveApplicationScreen<S extends ApplicationScreenId>(
    scope: ConfigurationScope,
    screenId: S,
): Promise<Extract<ActiveScreenConfiguration, { screenId: S }>> {
    if (!APPLICATION_SCREEN_IDS.includes(screenId)) throw Error('Unknown application screen');
    return (await resolveScreenConfiguration(scope, screenId)) as Extract<
        ActiveScreenConfiguration,
        { screenId: S }
    >;
}

/** Resolve shared context and exactly one active screen on entry. */
export async function resolveApplicationEntry(
    scope: ConfigurationScope,
    screenId: ApplicationScreenId = APPLICATION_SCREEN_IDS[0]!,
): Promise<ApplicationEntryConfiguration> {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const ancestry = tenantPath(tenantId);
    // Start active-screen rule loading before the independent synchronous policy work.
    const [screen, policy, processDefinition] = await Promise.all([
        resolveApplicationScreen(scope, screenId),
        Promise.resolve().then(() => resolvePolicy(tenantCatalogue, tenantId, productId, ancestry)),
        resolveApplicationProcess(scope, ancestry),
    ]);
    if (!processDefinition.steps.some((step) => step.screen === screenId))
        throw Error('Screen is not part of this process');
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        ancestry,
        policy,
        processDefinition,
        screen,
    });
}

/**
 * Registration's field constraints and next-screen lists for one write, from one rules load.
 * The service validates the data first and only then picks NEXT's destination (ADR-045).
 */
export async function resolveRegistrationChecks(scope: ConfigurationScope) {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const processDefinition = await resolveApplicationProcess(scope, tenantPath(tenantId));
    return resolveScreenChecks(scope, processScreen(processDefinition, 'registration'));
}
