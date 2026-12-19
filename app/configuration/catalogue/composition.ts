import {
    resolveComposition,
    freezeDefinition,
    type CompositionOperation,
    type ComposedSection,
} from '#framework/configuration/index.ts';
import {
    applicationMetadata,
    screenMetadata,
    type ScreenComposition,
} from '#app/screens/catalogue/catalogue.server.ts';
import type { ProductDefinition } from '#app/products/contract.ts';
import { productRegistrations } from '#app/products/registry.ts';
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

// Product-only base plans are finite authored combinations, not a tenant/screen result cache.
const basePlans = Object.freeze(
    Object.fromEntries(
        Object.entries(productRegistrations).map(([productId, product]) => [
            productId,
            Object.freeze(
                Object.fromEntries(
                    (Object.keys(compositionDefinitions) as CompositionScreenId[]).map((screen) => {
                        const plan = freezeDefinition(
                            standardProductComposition(productId, product, screen),
                        );
                        return [
                            screen,
                            Object.freeze({
                                ...plan,
                                base: resolveComposition(
                                    plan.registry,
                                    plan.base,
                                    [],
                                    plan.requiredSections,
                                ),
                            }),
                        ];
                    }),
                ),
            ),
        ]),
    ),
);
const emptyComposition: readonly ComposedSection[] = Object.freeze([]);

/** Reuse the product base and allocate only when matching rules change the structure. */
export function resolveScreenComposition(
    productId: string,
    screen: string,
    overrides: readonly CompositionOperation[],
): readonly ComposedSection[] {
    if (!Object.hasOwn(compositionDefinitions, screen)) return emptyComposition;
    if (!Object.hasOwn(basePlans, productId))
        throw Error('Unknown registered product: ' + productId);
    const plan = basePlans[productId]![screen]!;
    return overrides.length
        ? resolveComposition(plan.registry, plan.base, overrides, plan.requiredSections)
        : plan.base;
}

/** Resolve the separate top-region slots with the same allowlisted structural operations. */
export function resolveSharedComponents(
    screen: keyof typeof screenMetadata,
    operations: readonly CompositionOperation[],
): readonly ComposedSection[] {
    const definition = screenMetadata[screen].sharedComponents;
    return resolveComposition(definition?.registry ?? {}, definition?.base ?? [], operations, []);
}
