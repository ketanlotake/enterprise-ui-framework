import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';

/**
 * Next-screen rules for the application journey (ADR-045). A screen action lists its possible
 * destinations in order (`next: [{ when: 'rule', to: 'A102' }, { to: 'A101' }]`) and the first
 * entry whose rule holds wins. Rules are small, pure TypeScript functions over the validated
 * business model and scope. They choose a UI destination only; the server still validates the
 * data and accepts only destinations on that action's allowed list.
 */
export type FlowFacts = Readonly<{
    tenantId: string;
    productId: string;
    /** The validated model the action carries (registration data or the frozen review snapshot). */
    model?: Readonly<Record<string, unknown>>;
    /** Set once the application has been submitted. */
    receiptId?: string | null;
}>;

export const flowRules = Object.freeze({
    /** The application has a committed receipt. */
    submitted: (facts: FlowFacts) => Boolean(facts.receiptId),
    /** The applicant chose monthly payment. */
    monthlyPayment: (facts: FlowFacts) => facts.model?.payment === 'monthly',
    /** The applicant chose annual payment. */
    annualPayment: (facts: FlowFacts) => facts.model?.payment === 'annual',
} satisfies Readonly<Record<string, (facts: FlowFacts) => boolean>>);
export type FlowRuleId = keyof typeof flowRules;

export type FlowDestination = Readonly<{ when?: string; to: string }>;
/** Resolved destinations for every journey screen and action in one scope. */
export type ApplicationFlow = Readonly<
    Partial<Record<ApplicationScreenId, Readonly<Record<string, readonly FlowDestination[]>>>>
>;

export function isFlowRule(id: string): id is FlowRuleId {
    return Object.hasOwn(flowRules, id);
}

/** Pick the first destination whose rule holds. The list must end with an unconditional entry. */
export function chooseDestination(
    destinations: readonly FlowDestination[] | undefined,
    facts: FlowFacts,
): ApplicationScreenId {
    if (!destinations?.length) throw Error('Screen action has no next screen');
    for (const { when, to } of destinations) {
        if (when === undefined) return to as ApplicationScreenId;
        if (!isFlowRule(when)) throw Error('Unknown next-screen rule: ' + when);
        if (flowRules[when](facts)) return to as ApplicationScreenId;
    }
    throw Error('No next screen matched');
}

/** Every screen an action can reach, for the backend's allowed list and for checks. */
export function possibleDestinations(destinations: readonly FlowDestination[] | undefined) {
    return [...new Set((destinations ?? []).map(({ to }) => to))].sort();
}

/**
 * The common flow, used when a caller passes none (tests and stories). It must equal the `next`
 * lists in the screens' metadata; `pnpm verify:config` fails if they differ.
 */
export const defaultApplicationFlow: ApplicationFlow = Object.freeze({
    A101: Object.freeze({ NEXT: Object.freeze([{ to: 'A102' }]) }),
    A102: Object.freeze({
        BACK: Object.freeze([{ when: 'submitted', to: 'A103' }, { to: 'A101' }]),
        SUBMIT: Object.freeze([{ to: 'A103' }]),
    }),
    A103: Object.freeze({ DETAILS: Object.freeze([{ to: 'A102' }]) }),
});

/** Next-screen lists of one screen's actions, as the browser holds them for the current screen. */
export type ScreenNext = Readonly<Record<string, readonly FlowDestination[]>>;

/** Read the next-screen lists from a resolved screen's actions (ADR-045). */
export function screenNext(screenActions: object): ScreenNext {
    const actions = screenActions as Readonly<
        Record<string, { next?: readonly FlowDestination[] }>
    >;
    return Object.freeze(
        Object.fromEntries(
            Object.entries(actions).flatMap(([action, { next }]) => (next ? [[action, next]] : [])),
        ),
    );
}
