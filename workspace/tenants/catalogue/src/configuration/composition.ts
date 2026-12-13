import {
    resolveComposition,
    selectScopedLayers,
    type CompositionOperation,
    type ComposedSection,
} from '#framework/configuration';
import { applicationMetadata, type ScreenComposition } from '#workspace/screen-metadata';
import type { ProductDefinition } from './product-contract.ts';
import { getProductDefinition } from './product-registry.ts';
import { configurationForScreen } from './layers.ts';
type Metadata = typeof applicationMetadata;
export type CompositionScreenId = {
    [S in keyof Metadata]: NonNullable<Metadata[S]['composition']> extends never ? never : S;
}[keyof Metadata];
const definitions = {} as Record<CompositionScreenId, ScreenComposition>;
for (const id of Object.keys(applicationMetadata) as (keyof Metadata)[]) {
    const composition = applicationMetadata[id].composition;
    if (composition !== undefined) definitions[id as CompositionScreenId] = composition;
}
export const compositionDefinitions = Object.freeze(definitions);
export type ApplicationComposition = Readonly<
    Record<CompositionScreenId, readonly ComposedSection[]>
>;
/** Product capabilities fill only slots declared by the owning screen. */
export function standardProductComposition(
    productId: string,
    product: ProductDefinition,
    screen: CompositionScreenId,
) {
    const def = compositionDefinitions[screen];
    const registry: Record<string, readonly string[]> = { ...def.registry };
    const sections: ComposedSection[] = [...def.base];
    const required: string[] = [...def.requiredSections];
    if (product.design && def.designSlot) {
        const { id, rendererSuffix } = def.designSlot,
            renderer = productId + rendererSuffix;
        registry[id] = [renderer];
        sections.push({ id, renderer });
        required.push(id);
    }
    const coverage =
        def.coverage.kind === 'product' ? 'coverage.' + productId : def.coverage.renderer;
    registry.coverage =
        def.coverage.kind === 'product'
            ? [coverage, ...(product.coverageVariants ?? [])]
            : [coverage];
    sections.push({ id: 'coverage', renderer: coverage });
    return { registry, base: sections, requiredSections: required };
}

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
