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

/** Local child flows suspend parent history; persisted callers must commit independently. */
export function updateActiveWorkflow<Id extends string, Input>(
    stack: readonly ScreenHistory<Id, Input>[],
    update: (active: ScreenHistory<Id, Input>) => ScreenHistory<Id, Input>,
): ScreenHistory<Id, Input>[] {
    const active = stack.at(-1);
    if (!active) throw Error('Workflow stack is empty');
    return [...stack.slice(0, -1), update(active)];
}

function replaceCurrentInput<Id extends string, Input>(
    history: ScreenHistory<Id, Input>,
    input: Input,
    reenter: boolean,
): ScreenHistory<Id, Input> {
    const current = history.entries.at(-1);
    if (!current) throw Error('Workflow history is empty');
    return {
        entries: [
            ...history.entries.slice(0, -1),
            {
                ...current,
                input: structuredClone(input),
                entryKey: reenter ? history.nextKey : current.entryKey,
            },
        ],
        nextKey: history.nextKey + Number(reenter),
    };
}

export function enterChildWorkflow<Id extends string, Input>(
    stack: readonly ScreenHistory<Id, Input>[],
    parentInput: Input,
    childId: Id,
    childInput: Input,
): ScreenHistory<Id, Input>[] {
    return [
        ...updateActiveWorkflow(stack, (history) =>
            replaceCurrentInput(history, parentInput, false),
        ),
        startScreenHistory(childId, childInput),
    ];
}

/** No result means cancellation: restore the suspended parent input, not the child draft. */
export function leaveChildWorkflow<Id extends string, Input>(
    stack: readonly ScreenHistory<Id, Input>[],
    result?: Input,
): ScreenHistory<Id, Input>[] {
    if (stack.length < 2) throw Error('No child workflow to leave');
    return updateActiveWorkflow(stack.slice(0, -1), (parent) =>
        replaceCurrentInput(parent, result ?? parent.entries.at(-1)!.input, true),
    );
}

/** Verify a committed destination against the caller's exact operation and allowed route. */
export function validateCommittedDestination<Id extends string>(
    acknowledgement: {
        workflowId: string;
        version: number;
        screenId: Id;
        receiptId?: string | null;
    },
    expected: {
        workflowId: string;
        version: number;
        targets: readonly Id[];
        requireReceipt?: boolean;
    },
): void {
    if (
        acknowledgement.workflowId !== expected.workflowId ||
        acknowledgement.version !== expected.version + 1 ||
        !expected.targets.includes(acknowledgement.screenId) ||
        (expected.requireReceipt && !acknowledgement.receiptId?.trim())
    )
        throw Error('Invalid workflow acknowledgement');
}
