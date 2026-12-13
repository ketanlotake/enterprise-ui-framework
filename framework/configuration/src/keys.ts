// Input: Optional scope key parts or scoped layer declarations.
// Flow: Encode key parts without collisions; index declarations by encoded scope.
// Output: Stable configuration keys and scoped layer lookup map.

/** Collision-free tuple key; undefined denotes a wildcard scope. */
export function configurationKey(...parts: readonly (string | undefined)[]): string {
    return parts.map((part) => (part === undefined ? '~' : part.length + ':' + part)).join('|');
}
export function indexScopedLayers<T extends { tenantId?: string; productId?: string }>(
    layers: readonly T[],
): ReadonlyMap<string, T> {
    const index = new Map<string, T>();
    for (const layer of layers) {
        const key = configurationKey(layer.tenantId, layer.productId);
        if (index.has(key)) throw Error('Duplicate configuration scope: ' + key);
        index.set(key, layer);
    }
    return index;
}
