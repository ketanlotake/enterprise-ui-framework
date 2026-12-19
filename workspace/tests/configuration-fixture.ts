import type {
    ComponentConfiguration,
    ResolvedTemplate,
    ComposedSection,
} from '../../framework/configuration/src/index.ts';
import {
    resolveTenantPolicy,
    resolveApplicationScreen,
    tenantPath,
} from '../tenants/catalogue/src/index.ts';
import { screenPresentation, type ConfigurationScope } from '../tenants/catalogue/src/snapshot.ts';
import {
    compositionDefinitions,
    type CompositionScreenId,
} from '../tenants/catalogue/src/configuration/composition.ts';
import {
    APPLICATION_SCREEN_IDS,
    type ApplicationScreenId,
} from '../screens/catalogue/identities.ts';

/** Test-only aggregate of independent per-screen resolvers for parity assertions. */
export async function resolveApplicationConfiguration(scope: ConfigurationScope) {
    const { tenantId, productId } = scope;
    const policy = resolveTenantPolicy(tenantId, productId);
    const ancestry = tenantPath(tenantId);
    const components: Record<string, ComponentConfiguration[string]> = {};
    const templates = {} as Record<ApplicationScreenId, ResolvedTemplate>;
    const composition = {} as Record<CompositionScreenId, readonly ComposedSection[]>;
    for (const id of APPLICATION_SCREEN_IDS) {
        const screen = await resolveApplicationScreen(scope, id);
        Object.assign(components, screenPresentation(screen));
        templates[id] = screen.template;
        if (Object.hasOwn(compositionDefinitions, id))
            composition[id as CompositionScreenId] = Object.freeze(
                [...screen.commonComponents, ...screen.dynamicComponents].sort(
                    (a, b) => a.position - b.position,
                ),
            );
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
