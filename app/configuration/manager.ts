import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './catalogue/index.ts';
import { resolvePolicy, type EffectivePolicy } from './catalogue/policy.ts';
import { resolveScreenConfiguration } from './catalogue/screen-resolver.ts';
import { resolveApplicationJourney } from './catalogue/journey-resolver.ts';
import { resolveApplicationFlow, resolveScreenFlow } from './catalogue/flow-resolver.ts';
import { journeyScreen } from '#app/journeys/application/definition/journey.ts';
import { chooseDestination } from '#app/journeys/application/definition/rules.ts';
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
    const [screen, policy, journey] = await Promise.all([
        resolveApplicationScreen(scope, screenId),
        Promise.resolve().then(() => resolvePolicy(tenantCatalogue, tenantId, productId, ancestry)),
        resolveApplicationJourney(scope, ancestry),
    ]);
    if (!journey.steps.some((step) => step.screen === screenId))
        throw Error('Screen is not part of this journey');
    const flow = await resolveApplicationFlow(scope, ancestry, journey);
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        ancestry,
        policy,
        journey,
        flow,
        screen,
    });
}

/**
 * The screen that registration's NEXT must go to for this validated data (ADR-045). The portal
 * server re-evaluates it so a browser cannot pick another allowed destination for NEXT.
 */
export async function expectedRegistrationNext(
    scope: ConfigurationScope,
    model: Readonly<Record<string, unknown>>,
): Promise<ApplicationScreenId> {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const ancestry = tenantPath(tenantId);
    const journey = await resolveApplicationJourney(scope, ancestry);
    const from = journeyScreen(journey, 'registration');
    const flow = await resolveScreenFlow(scope, ancestry, from);
    return chooseDestination(flow.NEXT, { tenantId, productId, model });
}
