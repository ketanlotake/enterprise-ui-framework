'use client';
import { useRef } from 'react';
import type { ScreenConfiguration } from '#app/configuration/snapshot.ts';
import { useScreenActions } from '#framework/screen-engine/index.ts';
import { canSubmit } from '#app/journeys/application/workflow.ts';
import { journeyScreen } from '#app/journeys/application/definition/journey.ts';
import type { ConfirmationInput } from '#app/journeys/application/model.tsx';

/** Own submission, guarded review edits and mutation status for A102. */
export function useConfirmationActions(
    {
        state,
        dispatch,
        submit,
        journey,
    }: Pick<ConfirmationInput, 'state' | 'dispatch' | 'submit' | 'journey'>,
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
                        ? {
                              type: 'BACK_TO_COMPLETION',
                              screenId: journeyScreen(journey, 'completion'),
                          }
                        : sectionId
                          ? {
                                type: 'EDIT',
                                sectionId,
                                screenId: journeyScreen(journey, 'registration'),
                            }
                          : { type: 'BACK', screenId: journeyScreen(journey, 'registration') },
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
