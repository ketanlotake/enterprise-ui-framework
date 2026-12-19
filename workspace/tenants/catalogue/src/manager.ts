import { selectDeclarativePresentation } from '#framework/configuration';
import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './configuration/index.ts';
import { resolvePolicy, type EffectivePolicy } from './configuration/policy.ts';
import { resolveScreenConfiguration } from './configuration/screen-resolver.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import { APPLICATION_SCREEN_IDS, type ApplicationScreenId } from '#workspace/screen-identities';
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
    const { components, template, sharedComponents, presentation } =
        await resolveScreenConfiguration(scope, screenId);
    const sharedPresentation = selectDeclarativePresentation(presentation, (id) =>
        sharedComponents.some((component) => component.id === id),
    );
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        screenId,
        // React Server Components require plain serializable objects, not null-prototype maps.
        components: Object.freeze({ ...components }),
        template,
        sharedComponents,
        ...(sharedPresentation ? { sharedPresentation } : {}),
    });
}
async function resolveActiveScreen(
    scope: ConfigurationScope,
    screenId: ApplicationScreenId,
): Promise<ActiveScreenConfiguration> {
    if (!APPLICATION_SCREEN_IDS.includes(screenId)) throw Error('Unknown application screen');
    const {
        components,
        template,
        composition,
        presentation,
        formComponents,
        events,
        summaryFields,
        sharedComponents,
    } = await resolveScreenConfiguration(scope, screenId);
    return Object.freeze({
        screenId,
        // React Server Components require plain serializable objects, not null-prototype maps.
        components: Object.freeze({ ...components }),
        template,
        composition,
        sharedComponents,
        ...(presentation ? { presentation } : {}),
        ...(formComponents.length ? { formComponents } : {}),
        ...(events.length ? { events } : {}),
        ...(summaryFields ? { summaryFields } : {}),
    });
}

export async function resolveApplicationScreen(
    scope: ConfigurationScope,
    screenId: ApplicationScreenId,
): Promise<ActiveScreenConfiguration> {
    return resolveActiveScreen(scope, screenId);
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
    const [screen, policy] = await Promise.all([
        resolveActiveScreen(scope, screenId),
        Promise.resolve().then(() => resolvePolicy(tenantCatalogue, tenantId, productId, ancestry)),
    ]);
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        ancestry,
        policy,
        screen,
    });
}
