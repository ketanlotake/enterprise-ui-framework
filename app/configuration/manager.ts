import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './catalogue/index.ts';
import { resolvePolicy, type EffectivePolicy } from './catalogue/policy.ts';
import { resolveScreenChecks, resolveScreenConfiguration } from './catalogue/screen-resolver.ts';
import {
    isProcessScreen,
    processRegistration,
    resolveProcess,
    startScreen,
    type ProcessDefinitionOf,
    type ProcessId,
    type ProcessScreenOf,
    type ProcessStageOf,
} from './catalogue/process-resolver.ts';
import { processScreen } from '#framework/configuration/index.ts';
import type { TemplateScreenId } from './catalogue/contracts.ts';
import type {
    ActiveScreenConfiguration,
    ConfigurationScope,
    PageConfiguration,
    ProcessEntryConfiguration,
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
/** What opening one process resolves (ADR-048). */
export type ProcessEntryOf<P extends ProcessId> = ProcessEntryConfiguration<
    ProcessDefinitionOf<P>,
    ProcessScreenOf<P>
>;

/** One screen of a process, resolved for one scope. */
export async function resolveProcessScreen<P extends ProcessId, S extends ProcessScreenOf<P>>(
    scope: ConfigurationScope,
    processId: P,
    screenId: S,
): Promise<ActiveScreenConfiguration<S>>;
export async function resolveProcessScreen<P extends ProcessId>(
    scope: ConfigurationScope,
    processId: P,
    screenId: string,
): Promise<ActiveScreenConfiguration<ProcessScreenOf<P>>>;
export async function resolveProcessScreen<P extends ProcessId>(
    scope: ConfigurationScope,
    processId: P,
    screenId: string,
) {
    if (!isProcessScreen(processId, screenId)) throw Error('Unknown process screen');
    return (await resolveScreenConfiguration(scope, screenId)) as ActiveScreenConfiguration<
        ProcessScreenOf<P>
    >;
}

/** Resolve shared context and exactly one active screen when a process is opened. */
export async function resolveProcessEntry<P extends ProcessId>(
    scope: ConfigurationScope,
    processId: P,
    screenId?: ProcessScreenOf<P>,
): Promise<ProcessEntryOf<P>> {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const ancestry = tenantPath(tenantId);
    const active: string = screenId ?? startScreen(processId);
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
 * The input stage's field constraints and next-screen lists for one write, from one rules load.
 * The service validates the data first and only then picks the destination (ADR-045, ADR-046).
 * The stage is the process's registered input stage unless a caller names another.
 */
export async function resolveStageChecks<P extends ProcessId>(
    scope: ConfigurationScope,
    processId: P,
    stage: ProcessStageOf<P> = processRegistration(processId).inputStage,
) {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const processDefinition = await resolveProcess(scope, tenantPath(tenantId), processId);
    return resolveScreenChecks(scope, processScreen(processDefinition, stage) as TemplateScreenId);
}
