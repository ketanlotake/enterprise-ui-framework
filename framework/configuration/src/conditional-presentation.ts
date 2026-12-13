import { configurationKey } from './keys.ts';
import type { ComponentConfiguration, ComponentPresentation } from './index.ts';
/** Reactive UI only. Business constraints stay in validated schemas and server policy. */
export type DynamicPresentationPatch = Readonly<
    Pick<
        ComponentPresentation,
        | 'label'
        | 'description'
        | 'order'
        | 'columns'
        | 'variant'
        | 'visible'
        | 'disabled'
        | 'readOnly'
        | 'required'
        | 'options'
        | 'min'
        | 'max'
        | 'minLength'
        | 'maxLength'
        | 'validationMessage'
    >
>;
/** Local form facts and validated backend facts; no response or form-state cache. */
export type ScreenFacts<Form, Backend> = Readonly<{
    form: Readonly<Form>;
    backend: Readonly<Backend>;
}>;
/** Denial-only constraints run after scoped presentation rules. */
export type PresentationGuard<Facts, Id extends string> = Readonly<{
    when: (facts: Readonly<Facts>) => boolean;
    components: Readonly<Partial<Record<Id, Readonly<{ visible?: false; disabled?: true }>>>>;
}>;
export type PresentationScope = Readonly<{ tenantId: string; productId: string }>;
export type ConditionalRule<Facts, Id extends string = string> = Readonly<{
    tenantId?: string;
    productId?: string;
    when: (facts: Readonly<Facts>) => boolean;
    components:
        | Readonly<Partial<Record<Id, DynamicPresentationPatch>>>
        | ((facts: Readonly<Facts>) => Readonly<Partial<Record<Id, DynamicPresentationPatch>>>);
}>;
export type ConditionalPresentationSpec<Facts, Id extends string = string> = Readonly<{
    ids: readonly Id[];
    /** Visibility is explicitly opt-in, never for mandatory slots/actions. */
    optionalVisibility?: readonly Id[];
    /** Explicit field opt-in; dynamic constraints may only tighten the static contract. */
    dynamicFields?: readonly Id[];
    rules: readonly ConditionalRule<Facts, Id>[];
    guards?: readonly PresentationGuard<Facts, Id>[];
}>;
/** Recompute from immutable static configuration, not from the last dynamic result. */
export function resolveConditionalPresentation<Facts, Id extends string>(
    base: ComponentConfiguration,
    screenId: string,
    scope: PresentationScope,
    ancestry: readonly string[],
    facts: Readonly<Facts>,
    spec: ConditionalPresentationSpec<Facts, Id>,
): ComponentConfiguration {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length)
        throw Error('Invalid presentation ancestry');
    const ranks = new Map<string, number>();
    const rank = (tenantId?: string, productId?: string) =>
        ranks.set(configurationKey(tenantId, productId), ranks.size);
    rank();
    rank(undefined, scope.productId);
    for (const tenantId of ancestry) {
        rank(tenantId);
        rank(tenantId, scope.productId);
    }
    const ids = new Set<string>(spec.ids),
        optional = new Set<string>(spec.optionalVisibility ?? []);
    const fields = new Set<string>(spec.dynamicFields ?? []);
    if ([...fields].some((id) => !ids.has(id) || !id.startsWith('field.')))
        throw Error('Unknown dynamic field ID');
    if ([...optional].some((id) => !ids.has(id))) throw Error('Unknown optional presentation ID');
    const applicable = spec.rules
        .map((rule, index) => ({
            rule,
            index,
            rank: ranks.get(configurationKey(rule.tenantId, rule.productId)),
        }))
        .filter((item) => item.rank !== undefined)
        .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0) || a.index - b.index);
    const result: Record<string, ComponentPresentation> = { ...base };
    for (const { rule } of applicable) {
        if (!rule.when(facts)) continue;
        const patches =
            typeof rule.components === 'function' ? rule.components(facts) : rule.components;
        for (const [id, value] of Object.entries(patches) as [
            string,
            DynamicPresentationPatch | undefined,
        ][]) {
            if (!value) continue;
            if (!ids.has(id) || !/^[-\w]+(?:\.[-\w]+)+$/.test(id))
                throw Error('Unknown dynamic component: ' + id);
            for (const [key, v] of Object.entries(value)) {
                const fieldProperty = [
                    'required',
                    'readOnly',
                    'options',
                    'min',
                    'max',
                    'minLength',
                    'maxLength',
                    'validationMessage',
                ].includes(key);
                if (fieldProperty && !fields.has(id))
                    throw Error('Dynamic field constraints not enabled: ' + id);
                const valid =
                    ((key === 'label' || key === 'description' || key === 'validationMessage') &&
                        typeof v === 'string') ||
                    (key === 'order' && typeof v === 'number' && Number.isFinite(v)) ||
                    (key === 'columns' && (v === 1 || v === 2)) ||
                    (key === 'variant' && ['text', 'outlined', 'contained'].includes(String(v))) ||
                    ((key === 'visible' || key === 'disabled') && typeof v === 'boolean') ||
                    ((key === 'required' || key === 'readOnly') && v === true) ||
                    (key === 'options' &&
                        Array.isArray(v) &&
                        v.every((item) => typeof item === 'string') &&
                        new Set(v).size === v.length) ||
                    ((key === 'min' || key === 'max') &&
                        typeof v === 'number' &&
                        Number.isFinite(v)) ||
                    ((key === 'minLength' || key === 'maxLength') &&
                        typeof v === 'number' &&
                        Number.isSafeInteger(v) &&
                        v >= 0);
                if (!valid) throw Error('Unsupported dynamic presentation property: ' + key);
            }
            const full = screenId + '.' + id,
                staticValue = base[full],
                prior = result[full];
            if (value.visible !== undefined && (!optional.has(id) || staticValue?.required))
                throw Error('Visibility is not configurable for: ' + id);
            // Dynamic rules cannot reveal statically hidden controls or enable a statically disabled one.
            const merged = { ...prior, ...value };
            if (prior?.required) merged.required = true;
            if (prior?.readOnly) merged.readOnly = true;
            if (value.options)
                merged.options = Object.freeze(
                    value.options.filter(
                        (option) => !prior?.options || prior.options.includes(option),
                    ),
                );
            if (value.min !== undefined && prior?.min !== undefined)
                merged.min = Math.max(value.min, prior.min);
            if (value.max !== undefined && prior?.max !== undefined)
                merged.max = Math.min(value.max, prior.max);
            if (value.minLength !== undefined && prior?.minLength !== undefined)
                merged.minLength = Math.max(value.minLength, prior.minLength);
            if (value.maxLength !== undefined && prior?.maxLength !== undefined)
                merged.maxLength = Math.min(value.maxLength, prior.maxLength);
            if (
                (merged.min !== undefined && merged.max !== undefined && merged.min > merged.max) ||
                (merged.minLength !== undefined &&
                    merged.maxLength !== undefined &&
                    merged.minLength > merged.maxLength)
            )
                throw Error('Conflicting dynamic constraints: ' + id);
            if (staticValue?.visible === false) merged.visible = false;
            if (merged.required && merged.visible === false)
                throw Error('Required field cannot be hidden: ' + id);
            if (staticValue?.disabled === true || staticValue?.readOnly === true)
                merged.disabled = true;
            result[full] = Object.freeze(merged);
        }
    }
    for (const guard of spec.guards ?? []) {
        if (!guard.when(facts)) continue;
        for (const [id, value] of Object.entries(guard.components) as [
            string,
            { visible?: false; disabled?: true } | undefined,
        ][]) {
            if (!value) continue;
            if (!ids.has(id) || !/^[-\w]+(?:\.[-\w]+)+$/.test(id))
                throw Error('Unknown dynamic component: ' + id);
            for (const [key, v] of Object.entries(value))
                if (!((key === 'visible' && v === false) || (key === 'disabled' && v === true)))
                    throw Error('Unsupported presentation guard: ' + key);
            const full = screenId + '.' + id;
            if (value.visible === false && (!optional.has(id) || result[full]?.required))
                throw Error('Visibility is not configurable for: ' + id);
            result[full] = Object.freeze({ ...result[full], ...value });
        }
    }
    return Object.freeze(result);
}
