// Input: Tenant hierarchy, cache keys, scoped layers and typed component configuration.
// Flow: Resolve ancestry and precedence; cache bounded results; apply field rules/defaults.
// Output: Generic hierarchy/cache helpers, resolved presentation and field issues.

/** Generic ancestry resolution, with no business catalogue dependency. */
// Hierarchy: validate and resolve ancestry before selecting scoped layers.
export function createHierarchy<T extends { parentId?: string }>(
    tenants: Readonly<Record<string, T>>,
) {
    const ids = Object.freeze(Object.keys(tenants));
    const paths = new Map<string, readonly string[]>();
    const has = (id: string) => Object.hasOwn(tenants, id);
    function path(id: string): readonly string[] {
        const cached = paths.get(id);
        if (cached) return cached;
        const seen = new Set<string>();
        const result: string[] = [];
        let current: string | undefined = id;
        while (current !== undefined) {
            if (!has(current) || seen.has(current)) throw new Error('Invalid tenant hierarchy');
            seen.add(current);
            result.unshift(current);
            current = tenants[current]!.parentId;
        }
        const value = Object.freeze(result);
        paths.set(id, value);
        return value;
    }
    for (const id of ids) path(id);
    return Object.freeze({ ids, has, path, root: (id: string) => path(id)[0]! });
}
/** Finite keys supplied by the application; never cache user data here. */
// Cache: reuse bounded configuration results without changing their contents.
export function createConfigurationCache<T>(allowed: (key: string) => boolean, capacity = 512) {
    if (!Number.isSafeInteger(capacity) || capacity < 1)
        throw Error('Invalid configuration cache capacity');
    const cache = new Map<string, T>();
    let hits = 0,
        misses = 0,
        evictions = 0,
        buildMs = 0;
    const resolve = (key: string, build: () => T): T => {
        if (!allowed(key)) throw Error('Invalid configuration key');
        if (cache.has(key)) {
            hits++;
            const value = cache.get(key)!;
            cache.delete(key);
            cache.set(key, value);
            return value;
        }
        misses++;
        const start = performance.now();
        const value = build();
        buildMs += performance.now() - start;
        if (cache.size >= capacity) {
            cache.delete(cache.keys().next().value!);
            evictions++;
        }
        cache.set(key, value);
        return value;
    };
    return Object.assign(resolve, {
        stats: () =>
            Object.freeze({ size: cache.size, capacity, hits, misses, evictions, buildMs }),
    });
}
import { configurationKey } from './keys.ts';
export * from './keys.ts';
/** Select only applicable indexed layers in deterministic root-to-leaf order. */
// Layer selection: preserve the configured scope precedence.
export function selectScopedLayers<T>(
    index: ReadonlyMap<string, T>,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): T[] {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length)
        throw Error('Invalid configuration ancestry');
    const selected: T[] = [];
    function add(tenantId?: string, productId?: string) {
        const key = configurationKey(tenantId, productId);
        const layer = index.get(key);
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

/** Generic presentation patches. Business validation and handlers are not data-configurable. */
export type ComponentPresentation = Readonly<{
    label?: string;
    description?: string;
    visible?: boolean;
    disabled?: boolean;
    order?: number;
    columns?: 1 | 2;
    component?: 'select' | 'radio';
    variant?: 'text' | 'outlined' | 'contained';
    options?: readonly string[];
    defaultValue?: string;
    required?: boolean;
    readOnly?: boolean;
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
    precision?: number;
    expanded?: boolean;
    validationMessage?: string;
}>;
export type ComponentLayer = Readonly<{
    tenantId?: string;
    productId?: string;
    components: Readonly<Record<string, ComponentPresentation>>;
}>;
export type ComponentConfiguration = Readonly<Record<string, ComponentPresentation>>;
// Presentation: resolve inherited properties for the active scope.
export function resolveComponentConfiguration(
    layers: readonly ComponentLayer[],
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): ComponentConfiguration {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length)
        throw new Error('Invalid component ancestry');
    const registry = new Map<string, ComponentLayer>();
    for (const layer of layers) {
        const key = configurationKey(layer.tenantId, layer.productId);
        if (registry.has(key)) throw new Error('Duplicate component layer: ' + key);
        registry.set(key, layer);
    }
    const result: Record<string, ComponentPresentation> = Object.create(null);
    function apply(tenantId?: string, productId?: string) {
        const layer = registry.get(configurationKey(tenantId, productId));
        for (const [id, patch] of Object.entries(layer?.components ?? {})) {
            if (!/^[a-zA-Z0-9_-]+(?:\.[a-zA-Z0-9_-]+)+$/.test(id))
                throw new Error('Invalid component ID: ' + id);
            for (const [key, value] of Object.entries(patch)) {
                if (!(
                    (['label', 'description', 'defaultValue', 'validationMessage'].includes(key) &&
                        typeof value === 'string') ||
                    (['visible', 'disabled', 'required', 'readOnly', 'expanded'].includes(key) &&
                        typeof value === 'boolean') ||
                    (['order', 'min', 'max', 'minLength', 'maxLength', 'precision'].includes(key) &&
                        typeof value === 'number' &&
                        Number.isFinite(value) &&
                        (!['minLength', 'maxLength', 'precision'].includes(key) ||
                            (Number.isSafeInteger(value) && value >= 0))) ||
                    (key === 'columns' && (value === 1 || value === 2)) ||
                    (key === 'component' && ['select', 'radio'].includes(String(value))) ||
                    (key === 'variant' &&
                        ['text', 'outlined', 'contained'].includes(String(value))) ||
                    (key === 'options' &&
                        Array.isArray(value) &&
                        value.length > 0 &&
                        value.every((v) => typeof v === 'string') &&
                        new Set(value).size === value.length)
                ))
                    throw new Error('Invalid presentation property: ' + key);
            }
            const prior = result[id],
                merged = { ...prior, ...patch };
            if (prior?.required) merged.required = true;
            if (prior?.options && patch.options)
                merged.options = patch.options.filter((v) => prior.options!.includes(v));
            if (prior?.min !== undefined && patch.min !== undefined)
                merged.min = Math.max(prior.min, patch.min);
            if (prior?.max !== undefined && patch.max !== undefined)
                merged.max = Math.min(prior.max, patch.max);
            if (prior?.minLength !== undefined && patch.minLength !== undefined)
                merged.minLength = Math.max(prior.minLength, patch.minLength);
            if (prior?.maxLength !== undefined && patch.maxLength !== undefined)
                merged.maxLength = Math.min(prior.maxLength, patch.maxLength);
            if (prior?.precision !== undefined && patch.precision !== undefined)
                merged.precision = Math.min(prior.precision, patch.precision);
            if (prior?.readOnly) {
                merged.readOnly = true;
                merged.defaultValue = prior.defaultValue;
            }
            if (merged.options) merged.options = Object.freeze([...merged.options]);
            result[id] = Object.freeze(merged);
        }
    }
    apply();
    apply(undefined, scope.productId);
    for (const tenantId of ancestry) {
        apply(tenantId);
        apply(tenantId, scope.productId);
    }
    for (const [id, c] of Object.entries(result)) {
        if (
            c.options?.length === 0 ||
            (c.defaultValue !== undefined && c.options && !c.options.includes(c.defaultValue)) ||
            (c.min !== undefined && c.max !== undefined && c.min > c.max) ||
            (c.minLength !== undefined && c.maxLength !== undefined && c.minLength > c.maxLength) ||
            (c.readOnly && c.defaultValue === undefined)
        )
            throw new Error('Conflicting component configuration: ' + id);
    }
    return Object.freeze(result);
}

export type FieldIssue = { path: string[]; message: string };
// Form validation: report issues against resolved constraints.
export function configuredFieldIssues(
    data: unknown,
    config: ComponentConfiguration,
    screen: string,
): FieldIssue[] {
    const issues: FieldIssue[] = [];
    for (const [id, c] of Object.entries(config)) {
        const prefix = screen + '.field.';
        if (!id.startsWith(prefix)) continue;
        const path = id.slice(prefix.length).split('.');
        let value: unknown = data;
        for (const key of path)
            value =
                value && typeof value === 'object' && Object.hasOwn(value, key)
                    ? (value as Record<string, unknown>)[key]
                    : undefined;
        const str = String(value ?? ''),
            num = Number(str);
        const invalid = !str
            ? !!c.required || (!!c.readOnly && str !== c.defaultValue)
            : (!!c.options && !c.options.includes(str)) ||
              (!!c.readOnly && str !== c.defaultValue) ||
              (c.minLength !== undefined && str.length < c.minLength) ||
              (c.maxLength !== undefined && str.length > c.maxLength) ||
              (c.min !== undefined && (!Number.isFinite(num) || num < c.min)) ||
              (c.max !== undefined && (!Number.isFinite(num) || num > c.max)) ||
              (c.precision !== undefined &&
                  (!/^\d+(\.\d+)?$/.test(str) || (str.split('.')[1]?.length ?? 0) > c.precision));
        if (invalid)
            issues.push({
                path,
                message: c.validationMessage ?? 'Value does not meet configured requirements',
            });
    }
    return issues;
}
// Form defaults: derive values without mutating the caller's source.
export function configuredDefaults<T extends object>(
    source: T,
    config: ComponentConfiguration,
    screen: string,
): T {
    const result = structuredClone(source);
    for (const [id, c] of Object.entries(config)) {
        const prefix = screen + '.field.';
        if (!id.startsWith(prefix) || c.defaultValue === undefined) continue;
        const path = id.slice(prefix.length).split('.');
        let node: unknown = result;
        for (const key of path.slice(0, -1))
            node =
                node && typeof node === 'object' && Object.hasOwn(node, key)
                    ? (node as Record<string, unknown>)[key]
                    : undefined;
        const key = path.at(-1)!;
        if (node && typeof node === 'object' && Object.hasOwn(node, key))
            (node as Record<string, unknown>)[key] = c.defaultValue;
    }
    return result;
}

export * from './templates.ts';

export * from './composition.ts';

export * from './conditional-presentation.ts';
