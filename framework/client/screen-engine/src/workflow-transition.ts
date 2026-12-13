/** Ordered pure guards. A missing match does not imply a destination. */
export type Transition<Facts, Target> = Readonly<{
    when?: (facts: Readonly<Facts>) => boolean;
    target: Target;
}>;
export function selectTransition<Facts, Target>(
    facts: Readonly<Facts>,
    transitions: readonly Transition<Facts, Target>[],
): Target | undefined {
    return transitions.find((transition) => !transition.when || transition.when(facts))?.target;
}

/** Scope-specific workflow rules are owned by the workflow, never by screen actions. */
export type ScopedTransition<Facts, Target> = Transition<Facts, Target> &
    Readonly<{ tenantId?: string; productId?: string }>;

export function selectScopedTransition<Facts, Target>(
    facts: Readonly<Facts>,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
    rules: readonly ScopedTransition<Facts, Target>[],
): Target | undefined {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length)
        throw Error('Invalid workflow ancestry');
    const applicable = rules.flatMap((rule, index) => {
        const depth = rule.tenantId === undefined ? -1 : ancestry.indexOf(rule.tenantId);
        if (rule.tenantId !== undefined && depth < 0) return [];
        if (rule.productId !== undefined && rule.productId !== scope.productId) return [];
        return [{ rule, index, rank: (depth + 1) * 2 + Number(rule.productId !== undefined) }];
    });
    applicable.sort((a, b) => b.rank - a.rank || a.index - b.index);
    return selectTransition(
        facts,
        applicable.map(({ rule }) => rule),
    );
}

/** Mounted, UI-only history; the caller must commit persisted transitions before visiting. */
export type ScreenVisit<Id extends string, Input> = Readonly<{
    screenId: Id;
    entryKey: number;
    input: Input;
}>;
export type ScreenHistory<Id extends string, Input> = Readonly<{
    entries: readonly ScreenVisit<Id, Input>[];
    nextKey: number;
}>;
export function startScreenHistory<Id extends string, Input>(
    screenId: Id,
    input: Input,
): ScreenHistory<Id, Input> {
    return { entries: [{ screenId, input: structuredClone(input), entryKey: 0 }], nextKey: 1 };
}
export function visitScreen<Id extends string, Input>(
    history: ScreenHistory<Id, Input>,
    screenId: Id,
    input: Input,
): ScreenHistory<Id, Input> {
    return {
        entries: [
            ...history.entries,
            { screenId, input: structuredClone(input), entryKey: history.nextKey },
        ],
        nextKey: history.nextKey + 1,
    };
}
export function backScreen<Id extends string, Input>(
    history: ScreenHistory<Id, Input>,
): ScreenHistory<Id, Input> {
    if (history.entries.length <= 1) return history;
    // A return is a new entry (START runs again), but keeps the saved entry input.
    const previous = history.entries[history.entries.length - 2]!;
    return {
        entries: [...history.entries.slice(0, -2), { ...previous, entryKey: history.nextKey }],
        nextKey: history.nextKey + 1,
    };
}
