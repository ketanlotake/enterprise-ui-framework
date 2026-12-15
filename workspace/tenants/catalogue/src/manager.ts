import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './configuration/index.ts';
import { resolvePolicy, type EffectivePolicy } from './configuration/policy.ts';
import { createScreenResolver, templateDefinitions } from './configuration/screen-resolver.ts';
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
    const resolver = createScreenResolver(scope);
    if (!Object.hasOwn(templateDefinitions, screenId)) throw Error('Unknown screen');
    const { tenantId, productId } = scope;
    const { components, template } = await resolver.resolve(screenId);
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        screenId,
        // React Server Components require plain serializable objects, not null-prototype maps.
        components: Object.freeze({ ...components }),
        template,
    });
}
async function resolveActiveScreen(
    resolver: ReturnType<typeof createScreenResolver>,
    screenId: ApplicationScreenId,
): Promise<ActiveScreenConfiguration> {
    if (!APPLICATION_SCREEN_IDS.includes(screenId)) throw Error('Unknown application screen');
    const { components, template, composition, presentation, formComponents, summaryFields } =
        await resolver.resolve(screenId);
    return Object.freeze({
        screenId,
        // React Server Components require plain serializable objects, not null-prototype maps.
        components: Object.freeze({ ...components }),
        template,
        composition,
        ...(presentation ? { presentation } : {}),
        ...(formComponents.length ? { formComponents } : {}),
        ...(summaryFields ? { summaryFields } : {}),
    });
}

export async function resolveApplicationScreen(
    scope: ConfigurationScope,
    screenId: ApplicationScreenId,
): Promise<ActiveScreenConfiguration> {
    return resolveActiveScreen(createScreenResolver(scope), screenId);
}

/** Resolve shared context and registration only on first entry. */
export async function resolveApplicationEntry(
    scope: ConfigurationScope,
): Promise<ApplicationEntryConfiguration> {
    const { tenantId, productId } = scope;
    const resolver = createScreenResolver(scope);
    // Start active-screen rule loading before the independent synchronous policy work.
    const [screen, policy] = await Promise.all([
        resolveActiveScreen(resolver, APPLICATION_SCREEN_IDS[0]!),
        Promise.resolve().then(() =>
            resolvePolicy(tenantCatalogue, tenantId, productId, resolver.ancestry),
        ),
    ]);
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        ancestry: resolver.ancestry,
        policy,
        screen,
    });
}
