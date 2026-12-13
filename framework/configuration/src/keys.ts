/** Collision-free tuple key; undefined denotes a wildcard scope. */
export function configurationKey(...parts: readonly (string | undefined)[]): string {
    return parts.map((part) => (part === undefined ? '~' : part.length + ':' + part)).join('|');
}
export function indexScopedLayers<T extends { tenantId?: string; productId?: string }>(
    layers: readonly T[],
): Pick<ReadonlyMap<string, T>, 'get'> {
    const index = new Map<string, T>();
    for (const layer of layers) {
        const key = configurationKey(layer.tenantId, layer.productId);
        if (index.has(key)) throw Error('Duplicate configuration scope: ' + key);
        index.set(key, freezeDefinition(structuredClone(layer)));
    }
    return Object.freeze({ get: (key: string) => index.get(key) });
}

/** Index values are plain serializable configuration, never executable objects. */
function freezeDefinition<T>(value: T): T {
    if (value && typeof value === 'object') {
        for (const child of Object.values(value)) freezeDefinition(child);
        Object.freeze(value);
    }
    return value;
}
