/** Generic ancestry resolution, with no business catalogue dependency. */
export function createHierarchy<T extends { parentId?: string }>(tenants: Readonly<Record<string,T>>) {
    const ids = Object.freeze(Object.keys(tenants));
    const paths = new Map<string, readonly string[]>();
    const has = (id: string) => Object.hasOwn(tenants,id);
    function path(id: string): readonly string[] {
        const cached = paths.get(id); if (cached) return cached;
        const seen = new Set<string>(); const result: string[] = [];
        let current: string | undefined = id;
        while (current !== undefined) {
            if (!has(current) || seen.has(current)) throw new Error('Invalid tenant hierarchy');
            seen.add(current); result.unshift(current); current = tenants[current]!.parentId;
        }
        const value = Object.freeze(result); paths.set(id,value); return value;
    }
    for (const id of ids) path(id);
    return Object.freeze({ ids, has, path, root: (id: string) => path(id)[0]! });
}
/** Finite keys supplied by the application; never cache user data here. */
export function createConfigurationCache<T>(allowed: (key: string) => boolean) {
    const cache = new Map<string,T>();
    return (key: string, build: () => T): T => {
        if (!allowed(key)) throw new Error('Invalid configuration key');
        if (cache.has(key)) return cache.get(key)!;
        const value = build(); cache.set(key,value); return value;
    };
}
