'use client';
import { useRef } from 'react';
import type { ScreenConfiguration } from '@workspace/configuration-types';
import { useScreenActions } from '@company/screen-engine';
import { canSubmit } from '@workspace/application-workflow';
import { SCREEN_IDS } from '#workspace/screen-identities';
import type { ConfirmationInput } from '@workspace/application-model';

/** Own submission, guarded review edits and mutation status for A102. */
export function useConfirmationActions(
    { state, dispatch, submit }: Pick<ConfirmationInput, 'state' | 'dispatch' | 'submit'>,
    confirmed: boolean,
    bindings: ScreenConfiguration<'A102'>['screenActions'],
) {
    const editSectionId = useRef<string | undefined>(undefined);
    if (bindings.BACK.handler !== 'back' || bindings.SUBMIT.handler !== 'submit')
        throw Error('Unregistered confirmation action');
    const actions = useScreenActions({
        BACK: {
            loading: state.step === 'completion' ? 'button' : 'screen',
            execute: async () => {
                const sectionId = editSectionId.current;
                // The same screen's BACK event chooses a destination from the current state.
                await dispatch(
                    state.step === 'completion'
                        ? { type: 'BACK_TO_COMPLETION', screenId: SCREEN_IDS.completion }
                        : sectionId
                          ? { type: 'EDIT', sectionId, screenId: SCREEN_IDS.registration }
                          : { type: 'BACK', screenId: SCREEN_IDS.registration },
                );
            },
        },
        SUBMIT: {
            loading: bindings.SUBMIT.loading,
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
