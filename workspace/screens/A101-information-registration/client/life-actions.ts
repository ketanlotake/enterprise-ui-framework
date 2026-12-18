'use client';
import { awaitAbortable, updateFormModel, useScreenActions } from '@company/screen-engine';
import {
    useApplicationVariant,
    useWorkflowSession,
    premiumCalculationKey,
    premiumCalculationSchema,
    type PremiumCalculationState,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { useScreenConfiguration } from '@company/design-system';
import { configuredDefaults } from '@framework/configuration';
import { lifeDesignDefaults } from '@workspace/shared-life';
import type { UseFormReturn } from 'react-hook-form';
import type { ApplicationInput } from '@company/data-access';

/** Screen-owned handlers for the optional Life design component actions. */
export function useLifeDesignActions(form: UseFormReturn<ApplicationInput>) {
    const { getValues } = form;
    const variant = useApplicationVariant();
    const { calculatePremium, premiumCalculation, setPremiumCalculation } = useWorkflowSession(
        SCREEN_IDS.registration,
    );
    const { configuration, screenId } = useScreenConfiguration();
    const actions = useScreenActions({
        RESET_DESIGN: {
            loading: 'none',
            execute: () => {
                setPremiumCalculation(undefined);
                const defaults = configuredDefaults(
                    { lifeDesign: { ...lifeDesignDefaults } },
                    configuration,
                    screenId,
                );
                return updateFormModel(form, (_get, set) => {
                    set('lifeDesign', defaults.lifeDesign);
                });
            },
        },
        CALCULATE_PREMIUM: {
            loading: 'button',
            mode: 'latest-read',
            execute: async (signal) => {
                if (!calculatePremium) return;
                const input = variant.schema.safeParse(getValues());
                if (!input.success) {
                    setPremiumCalculation({ status: 'error' });
                    return;
                }
                const inputKey = premiumCalculationKey(input.data);
                if (!inputKey) throw Error('Invalid calculation input');
                const pending: PremiumCalculationState = { status: 'loading', inputKey };
                setPremiumCalculation(pending);
                try {
                    const result = premiumCalculationSchema.parse(
                        await awaitAbortable(
                            calculatePremium(structuredClone(input.data), signal),
                            signal,
                        ),
                    );
                    if (result.currency !== input.data.lifeDesign?.currency)
                        throw Error('Calculation currency mismatch');
                    if (signal.aborted) return;
                    setPremiumCalculation((current) =>
                        current !== pending
                            ? current
                            : premiumCalculationKey(getValues()) === inputKey
                              ? { status: 'ready', inputKey, result: Object.freeze(result) }
                              : undefined,
                    );
                } catch {
                    setPremiumCalculation((current) =>
                        current === pending ? { status: 'error', inputKey } : current,
                    );
                }
            },
        },
    });
    return { actions, calculatePremium, premiumCalculation };
}
