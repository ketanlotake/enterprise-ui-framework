'use client';
import { useFormContext, useWatch } from 'react-hook-form';
import { Stack } from '@mui/material';
import { useScreenConfiguration, ConditionalPresentation } from '@company/design-system';
import { ConfiguredFormTree } from '@company/screen-templates';
import { awaitAbortable, updateFormModel, useScreenActions } from '@company/screen-engine';
import {
    configuredDefaults,
    type ConfiguredComponent,
    type ComponentEventBinding,
    type DeclarativePresentationSpec,
} from '@framework/configuration';
import { tenantPath, type AppContext } from '@workspace/scope';
import type { ApplicationInput } from '@company/data-access';
import { lifeDesignDefaults } from '@workspace/shared-life';
import {
    useApplicationVariant,
    useWorkflowSession,
    premiumCalculationKey,
    premiumCalculationSchema,
    type PremiumCalculationState,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';

/** Product-specific display units and registered reset/calculation actions. */
export function LifeProductDesign({
    workspace,
    presentation,
    nodes,
    events,
}: {
    workspace: AppContext;
    presentation?: DeclarativePresentationSpec;
    nodes?: readonly ConfiguredComponent[];
    events?: readonly ComponentEventBinding[];
}) {
    const form = useFormContext<ApplicationInput>();
    const { control, getValues } = form;
    const variant = useApplicationVariant();
    const { calculatePremium, premiumCalculation, setPremiumCalculation } = useWorkflowSession(
        SCREEN_IDS.registration,
    );
    const { configuration, screenId } = useScreenConfiguration();
    const [course, currency, premiumMethod, receiptCurrency] = useWatch({
        control,
        name: [
            'lifeDesign.course',
            'lifeDesign.currency',
            'lifeDesign.premiumMethod',
            'lifeDesign.receiptCurrency',
        ],
    });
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
    if (!presentation || !nodes?.length) throw Error('Life screen definition required');
    const foreign = !!currency && currency !== 'JPY';
    const receiptUnit =
        receiptCurrency === 'JPY' ? 'JPY' : receiptCurrency === 'foreign' ? currency : undefined;
    return (
        <ConditionalPresentation
            scope={workspace}
            ancestry={tenantPath(workspace.tenantId)}
            facts={{
                form: { currency, course, premiumMethod },
                backend: {
                    calculationStatus:
                        premiumCalculation?.inputKey &&
                        premiumCalculation.inputKey === premiumCalculationKey(getValues())
                            ? premiumCalculation.status
                            : 'idle',
                },
            }}
            spec={presentation}
        >
            <Stack spacing={1.5}>
                <ConfiguredFormTree
                    nodes={nodes}
                    events={events}
                    units={{
                        'field.lifeDesign.singlePremium': currency || undefined,
                        'field.lifeDesign.exchangeRate': foreign ? 'JPY / ' + currency : undefined,
                        'field.lifeDesign.desiredPayment': receiptUnit || undefined,
                    }}
                    disabledActions={[
                        ...(!calculatePremium || actions.busy ? ['CALCULATE_PREMIUM'] : []),
                        ...(actions.busy ? ['RESET_DESIGN'] : []),
                    ]}
                    runAction={(id) => {
                        if (id === 'RESET_DESIGN' || id === 'CALCULATE_PREMIUM')
                            void actions.run(id);
                        else throw Error('Unregistered Life action: ' + id);
                    }}
                />
            </Stack>
        </ConditionalPresentation>
    );
}
