import type { ComponentConfiguration } from '#framework/configuration';
import { tenantPath, supportsScope, type TenantId, type ProductId } from './scope.ts';
import { tenantCatalogue } from './configuration/index.ts';
import { resolvePolicy, type EffectivePolicy } from './configuration/policy.ts';
import { createScreenResolver, templateDefinitions } from './configuration/screen-resolver.ts';
import { resolveApplicationComposition } from './configuration/composition.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import { APPLICATION_SCREEN_IDS, type ApplicationScreenId } from '#workspace/screen-identities';
import type {
    ApplicationConfiguration,
    ConfigurationScope,
    PageConfiguration,
} from './snapshot.ts';
export type { EffectivePolicy };

export function resolveTenantPolicy(tenantId: TenantId, productId: ProductId) {
    if (!supportsScope(tenantId, productId)) throw Error('Unknown tenant or product');
    return resolvePolicy(tenantCatalogue, tenantId, productId, tenantPath(tenantId));
}
function validate(scope: ConfigurationScope) {
    if (!supportsScope(scope.tenantId, scope.productId)) throw Error('Unknown configuration scope');
}
/** Resolve only the requested page; never retain the result across requests. */
export function resolvePageConfiguration(
    scope: ConfigurationScope,
    screenId: TemplateScreenId,
): PageConfiguration {
    validate(scope);
    if (!Object.hasOwn(templateDefinitions, screenId)) throw Error('Unknown screen');
    const { tenantId, productId } = scope;
    const { components, template } = createScreenResolver(scope).resolve(screenId);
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
/** Assemble a fresh serializable snapshot for the current journey. */
export function resolveApplicationConfiguration(
    scope: ConfigurationScope,
): ApplicationConfiguration {
    validate(scope);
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
