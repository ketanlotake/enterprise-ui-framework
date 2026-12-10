/** Pure resolver; registrations are immutable, scoped and never mutated during render. */
export interface SlotEntry<T> {
    readonly tenantId?: string;
    readonly productId?: string;
    readonly value: T;
}
export function defineSlot<T>(id: string, entries: readonly SlotEntry<T>[]) {
    const seen = new Set<string>();
    const definitions = entries.map(entry => {
        const key = JSON.stringify([entry.tenantId ?? null, entry.productId ?? null]);
        if (seen.has(key)) throw new Error(`Duplicate registration: ${id} ${key}`);
        seen.add(key);
        return Object.freeze({ ...entry });
    });
    return Object.freeze({ id, entries: Object.freeze(definitions) });
}
export function resolveSlot<T>(slot: ReturnType<typeof defineSlot<T>>, scope: { tenantId: string; productId: string }): T {
    // A combined override wins; product-specific behavior wins over a generic tenant fallback.
    // Use a combined registration for any intentional tenant/product conflict.
    const match = (tenantId?: string, productId?: string) =>
        slot.entries.find(entry => entry.tenantId === tenantId && entry.productId === productId);
    const entry = match(scope.tenantId, scope.productId) ?? match(undefined, scope.productId)
        ?? match(scope.tenantId) ?? match();
    if (!entry) throw new Error(`No compatible implementation for ${slot.id}`);
    return entry.value;
}

/** Root-to-leaf ancestry must come from the trusted catalogue. Product-compatible replacements win. */
export function resolveHierarchicalSlot<T>(slot: ReturnType<typeof defineSlot<T>>, scope: { tenantId: string; productId: string }, ancestry: readonly string[]): T {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length) throw new Error('Invalid slot ancestry');
    const leafFirst = [...ancestry].reverse();
    const match = (tenantId?: string, productId?: string) => slot.entries.find(entry => entry.tenantId === tenantId && entry.productId === productId);
    const entry = leafFirst.map(id => match(id, scope.productId)).find(Boolean) ?? match(undefined, scope.productId)
        ?? leafFirst.map(id => match(id)).find(Boolean) ?? match();
    if (!entry) throw new Error(`No compatible implementation for ${slot.id}`);
    return entry.value;
}
