'use client';
import { createApplication, type ApplicationInput } from '@company/data-access';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { scopeKey, type AppContext } from '@workspace/scope';
import { useScreenActions } from '@company/screen-engine';
import { canSubmit } from '@workspace/application-workflow';
import type { ConfirmationInput } from './screen';

/** Own submission, guarded review edits and mutation status for A102. */
export function useConfirmationActions(
    workspace: AppContext,
    { state, dispatch }: Pick<ConfirmationInput, 'state' | 'dispatch'>,
    confirmed: boolean,
) {
    const cache = useQueryClient();
    const mutation = useMutation({
        mutationFn: (data: ApplicationInput) => createApplication(workspace, data),
        retry: false,
        onSuccess: () => {
            void cache.invalidateQueries({ queryKey: ['customers', ...scopeKey(workspace)] });
        },
    });
    const actions = useScreenActions({
        SUBMIT: {
            loading: 'screen',
            execute: async (signal) => {
                if (!canSubmit(state, confirmed, mutation.isPending)) return;
                const snapshot = state.snapshot;
                try {
                    const receipt = await mutation.mutateAsync({ ...snapshot });
                    if (!signal.aborted)
                        dispatch({
                            type: 'SUBMISSION_RESULT',
                            result: { status: 'success', receipt },
                            snapshot,
                        });
                } catch (error) {
                    if (!signal.aborted)
                        dispatch({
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
        dispatch(sectionId ? { type: 'EDIT', sectionId } : { type: 'BACK' });
    }
    return { actions, pending, complete, edit, mutationError: mutation.isError };
}
