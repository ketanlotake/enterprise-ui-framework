'use client';
import { bindScreenActions, useScreenActions } from '@company/screen-engine';
import type { RegistrationConfiguration } from './composition';
import { applicationDefaults, type RegistrationInput } from '@workspace/application-model';
import { initialPanels } from '@workspace/application-sections';

/** Register local actions; NEXT emits a validated outcome, not a destination screen. */
export function useRegistrationActions({
    methods,
    variant,
    dispatch,
    setInvalid,
    setPanels,
    screenActions,
}: Pick<RegistrationInput, 'methods' | 'variant' | 'dispatch' | 'setInvalid' | 'setPanels'> & {
    screenActions: RegistrationConfiguration['screenActions'];
}) {
    const review = methods.handleSubmit(
        async (data) => {
            setInvalid(false);
            await dispatch({ type: 'REGISTRATION_COMPLETED', data });
        },
        () => {
            setPanels({ contractor: true, insured: true, agent: true, payment: true });
            setInvalid(true);
        },
    );
    return useScreenActions(
        bindScreenActions(
            { NEXT: screenActions.NEXT, CLEAR: screenActions.CLEAR },
            {
                review: { execute: () => review() },
                clear: {
                    execute: () => {
                        methods.reset(applicationDefaults(variant));
                        setInvalid(false);
                        setPanels(initialPanels(variant));
                    },
                },
            },
        ),
    );
}
