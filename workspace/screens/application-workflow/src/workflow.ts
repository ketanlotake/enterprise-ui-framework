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
    if (state.step !== 'confirmation' || !receiptId.trim()) throw new Error('Valid confirmation and receipt required');
    return { step: 'completion', snapshot: state.snapshot, receiptId };
}
export function canSubmit<T>(state: ReviewState<T>, confirmed: boolean, pending: boolean): state is Extract<ReviewState<T>, { step: 'confirmation' }> {
    return state.step === 'confirmation' && confirmed && !pending;
}

/** Business workflow owns its progress labels; templates accept any number of steps. */
export const APPLICATION_STEPS=Object.freeze(['Information Registration','Confirmation','Completion'] as const);
