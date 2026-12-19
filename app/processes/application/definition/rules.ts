import {
    chooseDestination as chooseSharedDestination,
    type FlowDestination,
    type FlowFacts,
    type FlowRules,
} from '#framework/configuration/index.ts';
import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';

/**
 * Next-screen rules for the application process (ADR-045). A screen action lists its possible
 * destinations in order (`next: [{ when: 'rule', to: 'A102' }, { to: 'A101' }]`) and the first
 * entry whose rule holds wins. Rules are small, pure TypeScript functions over the validated
 * business model and scope. They choose a UI destination only; the server still validates the
 * data and accepts only destinations on that action's allowed list. The process registers them,
 * so the shared process service reads them without knowing this process (ADR-048).
 */
export const applicationRules = Object.freeze({
    /** The application has a committed receipt. */
    submitted: (facts: FlowFacts) => Boolean(facts.receiptId),
    /** The applicant chose monthly payment. */
    monthlyPayment: (facts: FlowFacts) => facts.model?.payment === 'monthly',
    /** The applicant chose annual payment. */
    annualPayment: (facts: FlowFacts) => facts.model?.payment === 'annual',
} satisfies FlowRules);

/** Pick the first application destination whose rule holds. */
export function chooseDestination(
    destinations: readonly FlowDestination[] | undefined,
    facts: FlowFacts,
): ApplicationScreenId {
    return chooseSharedDestination<ApplicationScreenId>(destinations, facts, applicationRules);
}
