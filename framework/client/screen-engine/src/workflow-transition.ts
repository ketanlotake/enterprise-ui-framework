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
