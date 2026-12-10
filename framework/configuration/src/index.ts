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

/** Generic presentation patches. Business validation and handlers are not data-configurable. */
export type ComponentPresentation = Readonly<{ label?: string; description?: string; visible?: boolean }>;
export type ComponentLayer = Readonly<{ tenantId?: string; productId?: string; components: Readonly<Record<string, ComponentPresentation>> }>;
export type ComponentConfiguration = Readonly<Record<string, ComponentPresentation>>;
export function resolveComponentConfiguration(layers: readonly ComponentLayer[], scope: { tenantId: string; productId: string }, ancestry: readonly string[]): ComponentConfiguration {
    if (ancestry.at(-1)!==scope.tenantId || new Set(ancestry).size!==ancestry.length) throw new Error('Invalid component ancestry');
    const registry = new Map<string, ComponentLayer>();
    for (const layer of layers) {
        const key=JSON.stringify([layer.tenantId??null,layer.productId??null]);
        if(registry.has(key)) throw new Error('Duplicate component layer: '+key);
        registry.set(key,layer);
    }
    const result: Record<string,ComponentPresentation> = Object.create(null);
    function apply(tenantId?:string, productId?:string) {
        const layer=registry.get(JSON.stringify([tenantId??null,productId??null]));
        for(const [id,patch] of Object.entries(layer?.components??{})) {
            if(!/^A[0-9]+\.[a-zA-Z][a-zA-Z0-9_.-]*$/.test(id)) throw new Error('Invalid component ID: '+id);
            for(const [key,value] of Object.entries(patch)) {
                if(!((key==='label'||key==='description')&&typeof value==='string'||key==='visible'&&typeof value==='boolean')) throw new Error('Invalid presentation property: '+key);
            }
            result[id]=Object.freeze({...result[id],...patch});
        }
    }
    apply();apply(undefined,scope.productId);
    for(const tenantId of ancestry){apply(tenantId);apply(tenantId,scope.productId);}
    return Object.freeze(result);
}
