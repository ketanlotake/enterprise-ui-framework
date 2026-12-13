import { configurationKey } from './keys.ts';
import type { ComponentConfiguration, ComponentPresentation } from './index.ts';
/** Reactive UI only. Business constraints stay in validated schemas and server policy. */
export type DynamicPresentationPatch = Readonly<
    Pick<
        ComponentPresentation,
        'label' | 'description' | 'order' | 'columns' | 'variant' | 'visible' | 'disabled'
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
    components: Readonly<Partial<Record<Id, DynamicPresentationPatch>>>;
}>;
export type ConditionalPresentationSpec<Facts, Id extends string = string> = Readonly<{
    ids: readonly Id[];
    /** Visibility is explicitly opt-in, never for mandatory slots/actions. */
    optionalVisibility?: readonly Id[];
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
        for (const [id, value] of Object.entries(rule.components) as [
            string,
            DynamicPresentationPatch | undefined,
        ][]) {
            if (!value) continue;
            if (!ids.has(id) || !/^[-\w]+(?:\.[-\w]+)+$/.test(id))
                throw Error('Unknown dynamic component: ' + id);
            for (const [key, v] of Object.entries(value)) {
                const valid =
                    ((key === 'label' || key === 'description') && typeof v === 'string') ||
                    (key === 'order' && typeof v === 'number' && Number.isFinite(v)) ||
                    (key === 'columns' && (v === 1 || v === 2)) ||
                    (key === 'variant' && ['text', 'outlined', 'contained'].includes(String(v))) ||
                    ((key === 'visible' || key === 'disabled') && typeof v === 'boolean');
                if (!valid) throw Error('Unsupported dynamic presentation property: ' + key);
            }
            const full = screenId + '.' + id,
                staticValue = base[full],
                prior = result[full];
            if (value.visible !== undefined && (!optional.has(id) || staticValue?.required))
                throw Error('Visibility is not configurable for: ' + id);
            // Dynamic rules cannot reveal statically hidden controls or enable a statically disabled one.
            const merged = { ...prior, ...value };
            if (staticValue?.visible === false) merged.visible = false;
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
            if (value.visible === false && (!optional.has(id) || base[full]?.required))
                throw Error('Visibility is not configurable for: ' + id);
            result[full] = Object.freeze({ ...result[full], ...value });
        }
    }
    return Object.freeze(result);
}
