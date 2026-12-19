'use client';
import { useScreenActions } from '@company/screen-engine';
import { applicationDefaults } from '@workspace/application-model';
import { initialPanels } from '@workspace/application-sections';
import type { RegistrationInput } from './screen';

/** Register local actions; NEXT emits a validated outcome, not a destination screen. */
export function useRegistrationActions({
    methods,
    variant,
    dispatch,
    setInvalid,
    setPanels,
}: Pick<RegistrationInput, 'methods' | 'variant' | 'dispatch' | 'setInvalid' | 'setPanels'>) {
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
    return useScreenActions({
        NEXT: { execute: () => review(), loading: 'button' },
        CLEAR: {
            execute: () => {
                methods.reset(applicationDefaults(variant));
                setInvalid(false);
                setPanels(initialPanels(variant));
            },
            loading: 'none',
        },
    });
}
