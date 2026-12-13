import type {
    ComponentConfiguration,
    ResolvedTemplate,
    ComposedSection,
} from '../../framework/configuration/src/index.ts';
import {
    resolveTenantPolicy,
    resolvePresentation,
    resolveScreenTemplate,
    tenantPath,
} from '../tenants/catalogue/src/index.ts';
import type { ConfigurationScope } from '../tenants/catalogue/src/snapshot.ts';
import {
    compositionDefinitions,
    resolveScreenComposition,
    type CompositionScreenId,
} from '../tenants/catalogue/src/configuration/composition.ts';
import {
    APPLICATION_SCREEN_IDS,
    type ApplicationScreenId,
} from '../screens/registry/identities.ts';

/** Test-only aggregate of independent per-screen resolvers for parity assertions. */
export function resolveApplicationConfiguration(scope: ConfigurationScope) {
    const { tenantId, productId } = scope;
    const policy = resolveTenantPolicy(tenantId, productId);
    const ancestry = tenantPath(tenantId);
    const components: Record<string, ComponentConfiguration[string]> = {};
    const templates = {} as Record<ApplicationScreenId, ResolvedTemplate>;
    const composition = {} as Record<CompositionScreenId, readonly ComposedSection[]>;
    for (const id of APPLICATION_SCREEN_IDS) {
        Object.assign(components, resolvePresentation(tenantId, productId, id));
        templates[id] = resolveScreenTemplate(tenantId, productId, id);
        if (Object.hasOwn(compositionDefinitions, id))
            composition[id as CompositionScreenId] = resolveScreenComposition(scope, ancestry, id);
    }
    return Object.freeze({
        scope: Object.freeze({ tenantId, productId }),
        ancestry,
        policy,
        components: Object.freeze(components),
        templates: Object.freeze(templates),
        composition: Object.freeze(composition),
    });
}
