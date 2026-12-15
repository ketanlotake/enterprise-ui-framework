'use client';
import { bindScreenActions, useScreenActions } from '@company/screen-engine';
import type { RegistrationConfiguration } from './composition';
import {
    applicationDefaults,
    useWorkflowSession,
    type RegistrationInput,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { initialPanels } from '@workspace/application-sections';

/** Register local actions; NEXT emits a validated outcome, not a destination screen. */
export function useRegistrationActions({
    methods,
    variant,
    dispatch,
    setShowValidationErrors,
    setPanels,
    screenActions,
}: Pick<
    RegistrationInput,
    'methods' | 'variant' | 'dispatch' | 'setShowValidationErrors' | 'setPanels'
> & {
    screenActions: RegistrationConfiguration['screenActions'];
}) {
    const { setPremiumCalculation } = useWorkflowSession(SCREEN_IDS.registration);
    const validateAndContinue = methods.handleSubmit(
        async (data) => {
            setShowValidationErrors(false);
            await dispatch({ type: 'REGISTRATION_COMPLETED', data });
        },
        () => {
            setPanels({ contractor: true, insured: true, agent: true, payment: true });
            setShowValidationErrors(true);
        },
    );
    return useScreenActions(
        bindScreenActions(
            { NEXT: screenActions.NEXT, CLEAR: screenActions.CLEAR },
            {
                validateAndContinue: { execute: () => validateAndContinue() },
                resetRegistration: {
                    execute: () => {
                        setPremiumCalculation(undefined);
                        methods.reset(applicationDefaults(variant));
                        setShowValidationErrors(false);
                        setPanels(initialPanels(variant));
                    },
                },
            },
        ),
    );
}
