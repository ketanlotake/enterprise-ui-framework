// Input: Read-only facts and ordered transition definitions.
// Flow: Find the first matching predicate or unconditional fallback.
// Output: Selected target or undefined.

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
