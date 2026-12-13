// Input: Current immutable navigation state and typed screen outcome.
// Flow: Validate the current step and snapshot; apply the matching transition and receipt guard.
// Output: Next navigation state; no API calls or navigation side effects.

import { selectTransition } from '#framework/workflow-transition';
/** Immutable, per-workflow transition model. No API calls or global mutable state. */
// State contract and snapshot guards.
export type ReviewState<T> =
    | { readonly step: 'registration' }
    | { readonly step: 'confirmation'; readonly snapshot: Readonly<T> }
    | { readonly step: 'completion'; readonly snapshot: Readonly<T>; readonly receiptId: string };
// Freeze a detached snapshot before entering confirmation.
export function beginReview<T extends object>(data: T): ReviewState<T> {
    const snapshot = structuredClone(data);
    function freeze(value: unknown): void {
        if (value && typeof value === 'object' && !Object.isFrozen(value)) {
            for (const child of Object.values(value)) freeze(child);
            Object.freeze(value);
        }
    }
    freeze(snapshot);
    return { step: 'confirmation', snapshot };
}
export function finishReview<T>(state: ReviewState<T>, receiptId: string): ReviewState<T> {
    if (state.step !== 'confirmation' || !receiptId.trim())
        throw new Error('Valid confirmation and receipt required');
    return { step: 'completion', snapshot: state.snapshot, receiptId };
}
export function canSubmit<T>(
    state: ReviewState<T>,
    confirmed: boolean,
    pending: boolean,
): state is Extract<ReviewState<T>, { step: 'confirmation' }> {
    return state.step === 'confirmation' && confirmed && !pending;
}

/** Business workflow owns its progress labels; templates accept any number of steps. */
export const APPLICATION_STEPS = Object.freeze([
    'Information Registration',
    'Confirmation',
    'Completion',
] as const);

/** Typed screen outcomes. Screens do not select destination IDs. */
// Screen outcomes are data; the workflow alone chooses the next state.
export type ApplicationEvent<T> =
    | { type: 'REGISTRATION_COMPLETED'; data: T }
    | { type: 'EDIT'; sectionId?: string }
    | { type: 'BACK' }
    | { type: 'SUBMISSION_RESULT'; result: SubmissionResult; snapshot: Readonly<T> }
    | { type: 'VIEW_RECEIPT_DETAILS' }
    | { type: 'BACK_TO_COMPLETION' };

export type SubmissionResult = Readonly<
    { status: 'success'; receipt: { id: string } } | { status: 'unconfirmed' }
>;

// Evaluate receipt success first; otherwise retain the confirmation step.
const submissionTransitions = [
    {
        when: (result: Readonly<SubmissionResult>) =>
            result.status === 'success' && result.receipt.id.trim().length > 0,
        target: 'completion',
    },
    { target: 'confirmation' },
] as const;

export type ApplicationNavigation<T> = Readonly<{
    review: ReviewState<T>;
    showReceiptDetails: boolean;
    submissionUnconfirmed?: boolean;
}>;

/** The workflow owns START, screen selection and every journey transition. */
export function startApplication<T>(): ApplicationNavigation<T> {
    return { review: { step: 'registration' }, showReceiptDetails: false };
}
// Apply one event to the current state, ignoring invalid or obsolete transitions.
export function applicationTransition<T extends object>(
    current: ApplicationNavigation<T>,
    event: ApplicationEvent<T>,
): ApplicationNavigation<T> {
    const state = current.review;
    switch (event.type) {
        case 'REGISTRATION_COMPLETED':
            return state.step === 'registration'
                ? { review: beginReview(event.data), showReceiptDetails: false }
                : current;
        case 'EDIT':
        case 'BACK':
            return state.step === 'confirmation'
                ? { review: { step: 'registration' }, showReceiptDetails: false }
                : current;
        case 'SUBMISSION_RESULT': {
            // Ignore results from a different or obsolete review instance.
            if (state.step !== 'confirmation' || event.snapshot !== state.snapshot) return current;
            const target = selectTransition<SubmissionResult, 'completion' | 'confirmation'>(
                event.result,
                submissionTransitions,
            );
            if (target === 'completion' && event.result.status === 'success')
                return {
                    review: finishReview(state, event.result.receipt.id),
                    showReceiptDetails: false,
                };
            return { ...current, submissionUnconfirmed: true };
        }
        case 'VIEW_RECEIPT_DETAILS':
            return state.step === 'completion' && !current.showReceiptDetails
                ? { ...current, showReceiptDetails: true }
                : current;
        case 'BACK_TO_COMPLETION':
            return state.step === 'completion' && current.showReceiptDetails
                ? { ...current, showReceiptDetails: false }
                : current;
    }
}
