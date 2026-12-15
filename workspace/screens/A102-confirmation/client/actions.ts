'use client';
import { useRef } from 'react';
import { useScreenActions } from '@company/screen-engine';
import { canSubmit } from '@workspace/application-workflow';
import type { ConfirmationInput } from '@workspace/application-model';

/** Own submission, guarded review edits and mutation status for A102. */
export function useConfirmationActions(
    { state, dispatch, submit }: Pick<ConfirmationInput, 'state' | 'dispatch' | 'submit'>,
    confirmed: boolean,
) {
    const editSectionId = useRef<string | undefined>(undefined);
    const actions = useScreenActions({
        BACK: {
            loading: 'screen',
            execute: async () => {
                const sectionId = editSectionId.current;
                await dispatch(sectionId ? { type: 'EDIT', sectionId } : { type: 'BACK' });
            },
        },
        BACK_TO_COMPLETION: {
            loading: 'button',
            execute: () => dispatch({ type: 'BACK_TO_COMPLETION' }),
        },
        SUBMIT: {
            loading: 'screen',
            execute: async (signal) => {
                if (!canSubmit(state, confirmed, false)) return;
                const snapshot = state.snapshot;
                try {
                    await submit(); // Runtime installs committed screen and receipt together.
                } catch (error) {
                    if (!signal.aborted)
                        await dispatch({
                            type: 'SUBMISSION_RESULT',
                            result: { status: 'unconfirmed' },
                            snapshot,
                        });
                    throw error;
                }
            },
        },
    });
    const pending = actions.busy;
    const complete = state.step === 'completion';
    function edit(sectionId?: string) {
        if (complete || pending || actions.isExecuting()) return;
        editSectionId.current = sectionId;
        void actions.run('BACK');
    }
    return { actions, pending, complete, edit };
}
