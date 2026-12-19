/** Generic ancestry resolution, with no business catalogue dependency. */
export function createHierarchy<T extends { parentId?: string }>(
    tenants: Readonly<Record<string, T>>,
) {
    const ids = Object.freeze(Object.keys(tenants));
    const paths = new Map<string, readonly string[]>();
    const has = (id: string) => Object.hasOwn(tenants, id);
    function buildPath(id: string): readonly string[] {
        const seen = new Set<string>();
        const result: string[] = [];
        let current: string | undefined = id;
        while (current !== undefined) {
            if (!has(current) || seen.has(current)) throw new Error('Invalid tenant hierarchy');
            seen.add(current);
            result.push(current);
            current = tenants[current]!.parentId;
        }
        const value = Object.freeze(result.reverse());
        return value;
    }
    for (const id of ids) paths.set(id, buildPath(id));
    function path(id: string): readonly string[] {
        const value = paths.get(id);
        if (!value) throw new Error('Invalid tenant hierarchy');
        return value;
    }
    return Object.freeze({ ids, has, path, root: (id: string) => path(id)[0]! });
}
import { configurationKey, selectScopedLayers } from './keys.ts';
export * from './keys.ts';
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
export function resolveComponentConfiguration(
    layers: readonly ComponentLayer[] | Pick<ReadonlyMap<string, ComponentLayer>, 'get'>,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): ComponentConfiguration {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length)
        throw new Error('Invalid component ancestry');
    const registry =
        'get' in layers
            ? layers
            : (() => {
                  const index = new Map<string, ComponentLayer>();
                  for (const layer of layers) {
                      const key = configurationKey(layer.tenantId, layer.productId);
                      if (index.has(key)) throw new Error('Duplicate component layer: ' + key);
                      index.set(key, layer);
                  }
                  return index;
              })();
    return mergeComponentConfiguration(
        selectScopedLayers(registry, scope, ancestry).map((layer) => layer.components),
    );
}

/** Merge already-selected patches in precedence order, sharing immutable values when possible. */
export function mergeComponentConfiguration(
    layers: readonly ComponentConfiguration[],
): ComponentConfiguration {
    const result: Record<string, ComponentPresentation> = Object.create(null);
    for (const layer of layers) {
        for (const [id, patch] of Object.entries(layer)) {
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
                        value.every((option) => typeof option === 'string') &&
                        new Set(value).size === value.length)
                ))
                    throw new Error('Invalid presentation property: ' + key);
            }
            const prior = result[id];
            if (
                !prior &&
                Object.isFrozen(patch) &&
                Object.getPrototypeOf(patch) === Object.prototype &&
                (!patch.options || Object.isFrozen(patch.options))
            ) {
                result[id] = patch;
                continue;
            }
            const merged = { ...prior, ...patch };
            if (prior?.required) merged.required = true;
            if (prior?.options && patch.options) {
                const allowed = new Set(prior.options);
                merged.options = patch.options.filter((option) => allowed.has(option));
            }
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
            if (merged.options && !Object.isFrozen(merged.options))
                merged.options = Object.freeze([...merged.options]);
            result[id] = Object.freeze(merged);
        }
    }
    for (const [id, presentation] of Object.entries(result)) {
        if (
            presentation.options?.length === 0 ||
            (presentation.defaultValue !== undefined &&
                presentation.options &&
                !presentation.options.includes(presentation.defaultValue)) ||
            (presentation.min !== undefined &&
                presentation.max !== undefined &&
                presentation.min > presentation.max) ||
            (presentation.minLength !== undefined &&
                presentation.maxLength !== undefined &&
                presentation.minLength > presentation.maxLength) ||
            (presentation.readOnly && presentation.defaultValue === undefined)
        )
            throw new Error('Conflicting component configuration: ' + id);
    }
    return Object.freeze(result);
}

export type FieldIssue = { path: string[]; message: string };
export function configuredFieldIssues(
    data: unknown,
    config: ComponentConfiguration,
    screen: string,
): FieldIssue[] {
    const issues: FieldIssue[] = [];
    for (const [id, field] of Object.entries(config)) {
        const prefix = screen + '.field.';
        if (!id.startsWith(prefix)) continue;
        const path = id.slice(prefix.length).split('.');
        let value: unknown = data;
        for (const key of path)
            value =
                value && typeof value === 'object' && Object.hasOwn(value, key)
                    ? (value as Record<string, unknown>)[key]
                    : undefined;
        const textValue = String(value ?? '');
        const numericValue = Number(textValue);
        const isInvalid = !textValue
            ? !!field.required || (!!field.readOnly && textValue !== field.defaultValue)
            : (!!field.options && !field.options.includes(textValue)) ||
              (!!field.readOnly && textValue !== field.defaultValue) ||
              (field.minLength !== undefined && textValue.length < field.minLength) ||
              (field.maxLength !== undefined && textValue.length > field.maxLength) ||
              (field.min !== undefined &&
                  (!Number.isFinite(numericValue) || numericValue < field.min)) ||
              (field.max !== undefined &&
                  (!Number.isFinite(numericValue) || numericValue > field.max)) ||
              (field.precision !== undefined &&
                  (!/^\d+(\.\d+)?$/.test(textValue) ||
                      (textValue.split('.')[1]?.length ?? 0) > field.precision));
        if (isInvalid)
            issues.push({
                path,
                message: field.validationMessage ?? 'Value does not meet configured requirements',
            });
    }
    return issues;
}
export function configuredDefaults<T extends object>(
    source: T,
    config: ComponentConfiguration,
    screen: string,
): T {
    const result = structuredClone(source);
    for (const [id, field] of Object.entries(config)) {
        const prefix = screen + '.field.';
        if (!id.startsWith(prefix) || field.defaultValue === undefined) continue;
        const path = id.slice(prefix.length).split('.');
        let node: unknown = result;
        for (const key of path.slice(0, -1))
            node =
                node && typeof node === 'object' && Object.hasOwn(node, key)
                    ? (node as Record<string, unknown>)[key]
                    : undefined;
        const key = path.at(-1)!;
        if (node && typeof node === 'object' && Object.hasOwn(node, key))
            (node as Record<string, unknown>)[key] = field.defaultValue;
    }
    return result;
}

export * from './templates.ts';

export * from './composition.ts';

export * from './conditional-presentation.ts';

export * from './component-tree.ts';
export * from './process.ts';
