import { selectTransition } from '#framework/screen-engine/workflow-transition.ts';
import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';
import { processScreen, processStage } from '#framework/configuration/index.ts';
import {
    applicationProcess,
    type ApplicationProcess,
} from '#app/processes/application/definition/process.ts';
/** Immutable, per-workflow transition model. No API calls or global mutable state. */
export type ReviewState<T> =
    | { readonly step: 'registration' }
    | { readonly step: 'confirmation'; readonly snapshot: Readonly<T> }
    | { readonly step: 'completion'; readonly snapshot: Readonly<T>; readonly receiptId: string };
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

/** Milestones come from the process steps. A receipt-detail view remains at completion. */
export function applicationProgress<T>(
    navigation: ApplicationNavigation<T>,
    processDefinition: ApplicationProcess = applicationProcess,
) {
    const active = processDefinition.steps.findIndex(
        ({ stage }) => stage === navigation.review.step,
    );
    return processDefinition.steps.map(({ stage: id, label }, index) => ({
        id,
        label,
        status: (index < active ? 'completed' : index === active ? 'current' : 'pending') as
            'completed' | 'current' | 'pending',
    }));
}

/**
 * A screen event is named after the screen action that raised it (NEXT, BACK, DETAILS; SUBMIT is
 * the submit flow), the same name the next-screen lists and the transport use (ADR-047). BACK
 * means "go back from here": from review it returns to input (optionally to one section), from
 * receipt details it returns to the result.
 */
export type NavigationEvent<T> = (
    { type: 'NEXT'; data: T } | { type: 'BACK'; sectionId?: string } | { type: 'DETAILS' }
) & { readonly screenId?: ApplicationScreenId };
export type ApplicationEvent<T> =
    | NavigationEvent<T>
    | { type: 'SUBMISSION_RESULT'; result: SubmissionResult; snapshot: Readonly<T> };

export type SubmissionResult = Readonly<
    { status: 'success'; receipt: { id: string } } | { status: 'unconfirmed' }
>;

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

/** The workflow owns START and the semantic state required by each application screen. */
export function startApplication<T>(): ApplicationNavigation<T> {
    return { review: { step: 'registration' }, showReceiptDetails: false };
}
/** Restore workflow state only from the validated, committed business model. */
export function restoreApplication<T extends object>(
    checkpoint: {
        screenId: ApplicationScreenId;
        model: T;
        receiptId?: string | null;
    },
    processDefinition: ApplicationProcess = applicationProcess,
): ApplicationNavigation<T> {
    const { screenId, model, receiptId } = checkpoint;
    const stage = processStage(processDefinition, screenId);
    if (stage === 'registration') {
        if (receiptId != null) throw Error('Registration cannot have a committed receipt');
        return startApplication<T>();
    }
    const confirmation = beginReview(model);
    if (receiptId != null)
        return {
            review: finishReview(confirmation, receiptId),
            showReceiptDetails: stage === 'confirmation',
        };
    if (stage !== 'confirmation') throw Error('Committed receipt required');
    return { review: confirmation, showReceiptDetails: false };
}

export function applicationTransition<T extends object>(
    current: ApplicationNavigation<T>,
    event: ApplicationEvent<T>,
): ApplicationNavigation<T> {
    const state = current.review;
    switch (event.type) {
        case 'NEXT':
            return state.step === 'registration'
                ? { review: beginReview(event.data), showReceiptDetails: false }
                : current;
        case 'BACK':
            if (state.step === 'confirmation')
                return { review: { step: 'registration' }, showReceiptDetails: false };
            return state.step === 'completion' && current.showReceiptDetails
                ? { ...current, showReceiptDetails: false }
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
        case 'DETAILS':
            return state.step === 'completion' && !current.showReceiptDetails
                ? { ...current, showReceiptDetails: true }
                : current;
    }
}

/** The acknowledged view must match the resulting business state, not a caller-selected target. */
export function applyCommittedApplicationTransition<T extends object>(
    current: ApplicationNavigation<T>,
    event: ApplicationEvent<T>,
    screenId: ApplicationScreenId,
    processDefinition: ApplicationProcess = applicationProcess,
): ApplicationNavigation<T> {
    const next = applicationTransition(current, event);
    if (next === current || next.submissionUnconfirmed)
        throw Error('Ineligible workflow transition');
    const eligibleScreen = processScreen(
        processDefinition,
        next.review.step === 'completion' && next.showReceiptDetails
            ? 'confirmation'
            : next.review.step,
    );
    if (
        screenId !== eligibleScreen ||
        ('screenId' in event && event.screenId !== undefined && event.screenId !== screenId)
    )
        throw Error('Ineligible committed screen');
    return next;
}
