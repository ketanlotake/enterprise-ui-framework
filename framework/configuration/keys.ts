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
export function freezeDefinition<T>(value: T): T {
    if (value && typeof value === 'object') {
        for (const child of Object.values(value)) freezeDefinition(child);
        Object.freeze(value);
    }
    return value;
}

/** Select only applicable indexed layers in deterministic root-to-leaf order. */
export function selectScopedLayers<T>(
    index: Pick<ReadonlyMap<string, T>, 'get'>,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): T[] {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length)
        throw Error('Invalid configuration ancestry');
    const selected: T[] = [];
    function add(tenantId?: string, productId?: string) {
        const layer = index.get(configurationKey(tenantId, productId));
        if (layer !== undefined) selected.push(layer);
    }
    add();
    add(undefined, scope.productId);
    for (const tenantId of ancestry) {
        add(tenantId);
        add(tenantId, scope.productId);
    }
    return selected;
}
