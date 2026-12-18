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
/** Serializable conditions for configuration transported across the server/client boundary. */
type ConditionValue = string | number | boolean | null;
export type PresentationCondition =
    | Readonly<{ path: string; operator: 'equals' | 'notEquals'; value: ConditionValue }>
    | Readonly<{ path: string; operator: 'in'; value: readonly ConditionValue[] }>
    | Readonly<{ path: string; operator: 'notEmpty' | 'isEmpty' | 'exists' }>
    | Readonly<{ all: readonly PresentationCondition[] }>
    | Readonly<{ any: readonly PresentationCondition[] }>
    | Readonly<{ not: PresentationCondition }>;

function readFact(facts: unknown, path: string): unknown {
    const keys = path.split('.');
    const forbidden = ['__proto__', 'prototype', 'constructor'];
    if (keys.some((key) => !/^[-\w]+$/.test(key) || forbidden.includes(key)))
        throw Error('Invalid presentation fact path: ' + path);
    let value = facts;
    for (const key of keys) {
        if (value === null || typeof value !== 'object' || !Object.hasOwn(value, key))
            return undefined;
        value = (value as Record<string, unknown>)[key];
    }
    return value;
}

/** Pure evaluation: no arbitrary code, mutations, or service calls. */
export function evaluatePresentationCondition(
    condition: PresentationCondition,
    facts: unknown,
): boolean {
    if ('all' in condition)
        return condition.all.every((item) => evaluatePresentationCondition(item, facts));
    if ('any' in condition)
        return condition.any.some((item) => evaluatePresentationCondition(item, facts));
    if ('not' in condition) return !evaluatePresentationCondition(condition.not, facts);
    const actual = readFact(facts, condition.path);
    const isEmpty = actual === undefined || actual === null || actual === '';
    switch (condition.operator) {
        case 'equals':
            return actual === condition.value;
        case 'notEquals':
            return actual !== undefined && actual !== condition.value;
        case 'in':
            return condition.value.some((value) => actual === value);
        case 'notEmpty':
            return !isEmpty;
        case 'isEmpty':
            return isEmpty;
        case 'exists':
            return actual !== undefined;
        default:
            throw Error('Unsupported presentation condition');
    }
}

export type DeclarativePresentationSpec = Readonly<{
    ids: readonly string[];
    optionalVisibility?: readonly string[];
    dynamicFields?: readonly string[];
    rules: readonly Readonly<{
        tenantId?: string;
        productId?: string;
        when: PresentationCondition;
        components: Readonly<Record<string, DynamicPresentationPatch>>;
    }>[];
}>;

/** Merge only the already selected scoped fragments, in resolution order. */
export function mergeDeclarativePresentation(
    specs: readonly DeclarativePresentationSpec[],
): DeclarativePresentationSpec | undefined {
    if (!specs.length) return undefined;
    const componentIds = specs.flatMap((spec) => spec.ids);
    const optionalComponentIds = specs.flatMap((spec) => spec.optionalVisibility ?? []);
    const dynamicFieldIds = specs.flatMap((spec) => spec.dynamicFields ?? []);
    const rules = specs.flatMap((spec) => spec.rules);
    return Object.freeze({
        ids: Object.freeze([...new Set(componentIds)]),
        optionalVisibility: Object.freeze([...new Set(optionalComponentIds)]),
        dynamicFields: Object.freeze([...new Set(dynamicFieldIds)]),
        rules: Object.freeze(rules),
    });
}

/** Select rule targets for a rendering region, preserving authored order and conditions. */
export function selectDeclarativePresentation(
    spec: DeclarativePresentationSpec | undefined,
    includes: (id: string) => boolean,
): DeclarativePresentationSpec | undefined {
    if (!spec) return undefined;
    const ids = spec.ids.filter(includes);
    if (!ids.length) return undefined;
    const selected = new Set(ids);
    const rules = spec.rules.flatMap((rule) => {
        const components = Object.fromEntries(
            Object.entries(rule.components).filter(([id]) => selected.has(id)),
        );
        return Object.keys(components).length ? [{ ...rule, components }] : [];
    });
    return {
        ids,
        optionalVisibility: spec.optionalVisibility?.filter((id) => selected.has(id)),
        dynamicFields: spec.dynamicFields?.filter((id) => selected.has(id)),
        rules,
    };
}

/** Denial-only constraints run after scoped presentation rules. */
export type PresentationGuard<Facts, Id extends string> = Readonly<{
    when: (facts: Readonly<Facts>) => boolean;
    components: Readonly<Partial<Record<Id, Readonly<{ visible?: false; disabled?: true }>>>>;
}>;
export type PresentationScope = Readonly<{ tenantId: string; productId: string }>;
export type ConditionalRule<Facts, Id extends string = string> = Readonly<{
    tenantId?: string;
    productId?: string;
    when: ((facts: Readonly<Facts>) => boolean) | PresentationCondition;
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
    // Bucket by scope rank in one pass; preserve authored order within each scope.
    const buckets: ConditionalRule<Facts, Id>[][] = Array.from({ length: ranks.size }, () => []);
    for (const rule of spec.rules) {
        const rank = ranks.get(configurationKey(rule.tenantId, rule.productId));
        if (rank !== undefined) buckets[rank]!.push(rule);
    }
    const result: Record<string, ComponentPresentation> = { ...base };
    for (const rule of buckets.flat()) {
        const conditionMatches =
            typeof rule.when === 'function'
                ? rule.when(facts)
                : evaluatePresentationCondition(rule.when, facts);
        if (!conditionMatches) continue;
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
                const isFieldConstraint = [
                    'required',
                    'readOnly',
                    'options',
                    'min',
                    'max',
                    'minLength',
                    'maxLength',
                    'validationMessage',
                ].includes(key);
                if (isFieldConstraint && !fields.has(id))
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
            if (value.options) {
                const allowed = prior?.options ? new Set(prior.options) : undefined;
                merged.options = Object.freeze(
                    value.options.filter((option) => !allowed || allowed.has(option)),
                );
            }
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
            if (staticValue?.disabled === true) merged.disabled = true;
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
