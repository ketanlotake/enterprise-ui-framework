// Input: Scope, ancestry, registered product and screen-owned composition layers.
// Flow: Resolve standard product composition; collect scoped operations; validate each screen plan.
// Output: Frozen application composition by screen ID.

import {
    resolveComposition,
    selectScopedLayers,
    type CompositionOperation,
} from '#framework/configuration';
import {
    compositionDefinitions,
    standardProductComposition,
    type ApplicationComposition,
    type CompositionScreenId,
} from './composition-contracts.ts';
import { getProductDefinition } from './product-registry.ts';
import { configurationForScreen } from './layers.ts';
/** Standard workflow plus explicit exceptional scope overrides. */
export function resolveApplicationComposition(
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): ApplicationComposition {
    const product = getProductDefinition(scope.productId);
    function resolve(screen: CompositionScreenId) {
        const def = standardProductComposition(scope.productId, product, screen);
        const overrides = selectScopedLayers(
            configurationForScreen(screen).composition,
            scope,
            ancestry,
        ).flatMap<CompositionOperation>((layer) => layer.operations);
        return resolveComposition(def.registry, def.base, overrides, def.requiredSections);
    }
    const result = {} as Record<CompositionScreenId, ReturnType<typeof resolve>>;
    for (const screen of Object.keys(compositionDefinitions) as CompositionScreenId[])
        result[screen] = resolve(screen);
    return Object.freeze(result);
}
