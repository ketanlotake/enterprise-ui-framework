'use client';
import { useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useScreenActions } from '@company/screen-engine';
import { canSubmit } from '@workspace/application-workflow';
import type { ConfirmationInput } from './screen';

/** Own submission, guarded review edits and mutation status for A102. */
export function useConfirmationActions(
    { state, dispatch, submit }: Pick<ConfirmationInput, 'state' | 'dispatch' | 'submit'>,
    confirmed: boolean,
) {
    const mutation = useMutation({
        mutationFn: () => submit(),
        retry: false,
        gcTime: 0,
    });
    const editSection = useRef<string | undefined>(undefined);
    const actions = useScreenActions({
        BACK: {
            loading: 'screen',
            execute: async () => {
                const sectionId = editSection.current;
                await dispatch(sectionId ? { type: 'EDIT', sectionId } : { type: 'BACK' });
            },
        },
        SUBMIT: {
            loading: 'screen',
            execute: async (signal) => {
                if (!canSubmit(state, confirmed, mutation.isPending)) return;
                const snapshot = state.snapshot;
                try {
                    const receipt = await mutation.mutateAsync();
                    if (!signal.aborted)
                        await dispatch({
                            type: 'SUBMISSION_RESULT',
                            result: { status: 'success', receipt },
                            snapshot,
                        });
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
    const pending = mutation.isPending || actions.busy;
    const complete = state.step === 'completion';
    function edit(sectionId?: string) {
        if (complete || pending || actions.isExecuting()) return;
        editSection.current = sectionId;
        void actions.run('BACK');
    }
    return { actions, pending, complete, edit, mutationError: mutation.isError };
}
