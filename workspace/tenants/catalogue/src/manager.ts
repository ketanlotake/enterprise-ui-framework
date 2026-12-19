import type { ComponentConfiguration } from '#framework/configuration';
import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './configuration/index.ts';
import { resolvePolicy, type EffectivePolicy } from './configuration/policy.ts';
import { createScreenResolver, templateDefinitions } from './configuration/screen-resolver.ts';
import {
    resolveApplicationComposition,
    resolveScreenComposition,
} from './configuration/composition.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import { APPLICATION_SCREEN_IDS, type ApplicationScreenId } from '#workspace/screen-identities';
import type {
    ApplicationConfiguration,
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
export function resolvePageConfiguration(
    scope: ConfigurationScope,
    screenId: TemplateScreenId,
): PageConfiguration {
    const resolver = createScreenResolver(scope);
    if (!Object.hasOwn(templateDefinitions, screenId)) throw Error('Unknown screen');
    const { tenantId, productId } = scope;
    const { components, template } = resolver.resolve(screenId);
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        screenId,
        components: Object.freeze({ ...components }),
        template,
    });
}
function resolveWorkflowScreens(resolver: ReturnType<typeof createScreenResolver>) {
    const components: Record<string, ComponentConfiguration[string]> = {};
    const templates = {} as Record<ApplicationScreenId, ReturnType<typeof resolver.template>>;
    for (const screenId of APPLICATION_SCREEN_IDS) {
        const screen = resolver.resolve(screenId);
        Object.assign(components, screen.components);
        templates[screenId] = screen.template;
    }
    return { components: Object.freeze(components), templates: Object.freeze(templates) };
}
/** Whole-journey verification helper; runtime uses the single-screen entry points below. */
export function resolveApplicationConfiguration(
    scope: ConfigurationScope,
): ApplicationConfiguration {
    const { tenantId, productId } = scope;
    const resolver = createScreenResolver(scope);
    const ancestry = resolver.ancestry;
    const policy = resolvePolicy(tenantCatalogue, tenantId, productId, ancestry);
    const { components, templates } = resolveWorkflowScreens(resolver);
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        ancestry,
        policy,
        components,
        composition: resolveApplicationComposition(scope, ancestry),
        templates,
    });
}

function activeScreen(
    scope: ConfigurationScope,
    resolver: ReturnType<typeof createScreenResolver>,
    screenId: ApplicationScreenId,
): ActiveScreenConfiguration {
    if (!APPLICATION_SCREEN_IDS.includes(screenId)) throw Error('Unknown application screen');
    const { components, template } = resolver.resolve(screenId);
    return Object.freeze({
        screenId,
        components: Object.freeze({ ...components }),
        template,
        composition: resolveScreenComposition(scope, resolver.ancestry, screenId),
    });
}

export function resolveApplicationScreen(
    scope: ConfigurationScope,
    screenId: ApplicationScreenId,
): ActiveScreenConfiguration {
    return activeScreen(scope, createScreenResolver(scope), screenId);
}

/** Resolve shared context and registration only on first entry. */
export function resolveApplicationEntry(scope: ConfigurationScope): ApplicationEntryConfiguration {
    const { tenantId, productId } = scope;
    const resolver = createScreenResolver(scope);
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        ancestry: resolver.ancestry,
        policy: resolvePolicy(tenantCatalogue, tenantId, productId, resolver.ancestry),
        screen: activeScreen(scope, resolver, APPLICATION_SCREEN_IDS[0]!),
    });
}
