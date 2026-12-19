import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './catalogue/index.ts';
import { resolvePolicy, type EffectivePolicy } from './catalogue/policy.ts';
import { resolveScreenChecks, resolveScreenConfiguration } from './catalogue/screen-resolver.ts';
import {
    isProcessScreen,
    resolveProcess,
    startScreen,
    type ProcessId,
} from './catalogue/process-resolver.ts';
import {
    processScreen,
    type ApplicationStage,
} from '#app/processes/application/definition/process.ts';
import type { TemplateScreenId } from './catalogue/contracts.ts';
import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';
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
/** One screen of a process, resolved for one scope. */
export async function resolveProcessScreen<S extends ApplicationScreenId>(
    scope: ConfigurationScope,
    processId: ProcessId,
    screenId: S,
): Promise<Extract<ActiveScreenConfiguration, { screenId: S }>> {
    if (!isProcessScreen(processId, screenId)) throw Error('Unknown process screen');
    return (await resolveScreenConfiguration(scope, screenId)) as Extract<
        ActiveScreenConfiguration,
        { screenId: S }
    >;
}

/** Resolve shared context and exactly one active screen when a process is opened. */
export async function resolveProcessEntry(
    scope: ConfigurationScope,
    processId: ProcessId,
    screenId?: ApplicationScreenId,
): Promise<ApplicationEntryConfiguration> {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const ancestry = tenantPath(tenantId);
    const active = screenId ?? startScreen(processId);
    // Start active-screen rule loading before the independent synchronous policy work.
    const [screen, policy, processDefinition] = await Promise.all([
        resolveProcessScreen(scope, processId, active),
        Promise.resolve().then(() => resolvePolicy(tenantCatalogue, tenantId, productId, ancestry)),
        resolveProcess(scope, ancestry, processId),
    ]);
    if (!processDefinition.steps.some((step) => step.screen === active))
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
 * One stage's field constraints and next-screen lists for one write, from one rules load. The
 * service validates the data first and only then picks the destination (ADR-045, ADR-046).
 */
export async function resolveStageChecks(
    scope: ConfigurationScope,
    processId: ProcessId,
    stage: ApplicationStage,
) {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const processDefinition = await resolveProcess(scope, tenantPath(tenantId), processId);
    return resolveScreenChecks(scope, processScreen(processDefinition, stage));
}
