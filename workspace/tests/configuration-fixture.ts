import type { ComponentConfiguration, ResolvedTemplate, ComposedSection } from '../../framework/configuration/src/index.ts';
import { resolveApplicationEntry, resolveApplicationScreen } from '../tenants/catalogue/src/index.ts';
import type { ConfigurationScope } from '../tenants/catalogue/src/snapshot.ts';
import { compositionDefinitions, type CompositionScreenId } from '../tenants/catalogue/src/configuration/composition.ts';
import { APPLICATION_SCREEN_IDS, type ApplicationScreenId } from '../screens/registry/identities.ts';

/** Test-only aggregation. Production resolves one screen at a time. */
export function resolveApplicationConfiguration(scope: ConfigurationScope) {
    const { scope: normalized, ancestry, policy } = resolveApplicationEntry(scope);
    const components: Record<string, ComponentConfiguration[string]> = {};
    const templates = {} as Record<ApplicationScreenId, ResolvedTemplate>;
    const composition = {} as Record<CompositionScreenId, readonly ComposedSection[]>;
    for (const id of APPLICATION_SCREEN_IDS) {
        const screen = resolveApplicationScreen(scope, id);
        Object.assign(components, screen.components);
        templates[id] = screen.template;
        if (Object.hasOwn(compositionDefinitions, id)) composition[id as CompositionScreenId] = screen.composition;
    }
    return Object.freeze({ scope: normalized, ancestry, policy, components: Object.freeze(components), templates: Object.freeze(templates), composition: Object.freeze(composition) });
}
