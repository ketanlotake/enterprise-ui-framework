// Input: Screen-owned component declarations.
// Flow: Assemble component identity metadata for configuration consumers.
// Output: Known component IDs and their derived types.

import { screenMetadata } from '#workspace/screen-metadata';
type Metadata = typeof screenMetadata;
type ProductIds<P> = {
    [K in keyof P]: P[K] extends readonly (infer I extends string)[] ? I : never;
}[keyof P];
type LocalId<M extends Metadata[keyof Metadata]> =
    M['componentIds'][number] | ProductIds<M['productComponents']>;
// Public compatibility type: local IDs are derived from the owning descriptor.
export type ComponentId = {
    [S in keyof Metadata]: `${S}.${LocalId<Metadata[S]> & string}`;
}[keyof Metadata];
export function assertComponentId(id: string): asserts id is ComponentId {
    const dot = id.indexOf('.'),
        screenId = id.slice(0, dot),
        local = id.slice(dot + 1);
    const screen = Object.hasOwn(screenMetadata, screenId)
        ? screenMetadata[screenId as keyof Metadata]
        : undefined;
    if (
        !screen ||
        dot < 0 ||
        (!(screen.componentIds as readonly string[]).includes(local) &&
            !Object.values(screen.productComponents).some((ids) =>
                (ids as readonly string[]).includes(local),
            ))
    )
        throw Error('Unknown component ID: ' + id);
}
