'use client';
import { useFormContext, useWatch } from 'react-hook-form';
import { Stack } from '@mui/material';
import { ConditionalPresentation } from '@company/design-system';
import { ConfiguredFormTree } from '@company/screen-templates';
import {
    type ConfiguredComponent,
    type ComponentEventBinding,
    type DeclarativePresentationSpec,
} from '@framework/configuration';
import { tenantPath, type AppContext } from '@workspace/scope';
import type { ApplicationInput } from '@company/data-access';
import { premiumCalculationKey } from '@workspace/application-model';
import { useLifeDesignActions } from '../life-actions';

/** Product-specific display units and presentation; screen actions are separately owned. */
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
    const [course, currency, premiumMethod, receiptCurrency] = useWatch({
        control,
        name: [
            'lifeDesign.course',
            'lifeDesign.currency',
            'lifeDesign.premiumMethod',
            'lifeDesign.receiptCurrency',
        ],
    });
    const { actions, calculatePremium, premiumCalculation } = useLifeDesignActions(form);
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
