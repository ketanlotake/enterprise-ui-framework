'use client';
import {
    bindScreenActions,
    updateFormModel,
    useScreenActions,
} from '#framework/screen-engine/index.ts';
import type { RegistrationConfiguration } from './composition';
import {
    applicationDefaults,
    useWorkflowSession,
    type RegistrationInput,
} from '#app/processes/application/model.tsx';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { initialPanels } from '#app/processes/application/sections.ts';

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

/** Business-owned handler; the renderer controls event detection and normalized payloads. */
export function useRegistrationComponentActions(
    methods: RegistrationInput['methods'],
    editable: boolean,
) {
    return useScreenActions({
        USE_CONTRACTOR_NAME: {
            loading: 'none',
            execute: async () => {
                if (!editable) return;
                const contractor = methods.getValues('name');
                if (!contractor.trim()) return;
                await updateFormModel(methods, (_get, set) => {
                    set('insuredPersonName', contractor);
                });
            },
        },
    });
}
