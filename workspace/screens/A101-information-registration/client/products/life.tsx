'use client';
import { useFormContext, useWatch } from 'react-hook-form';
import { Stack } from '@mui/material';
import { useScreenConfiguration, ConditionalPresentation } from '@company/design-system';
import { ConfiguredFormTree } from '@company/screen-templates';
import { useScreenActions } from '@company/screen-engine';
import {
    configuredDefaults,
    type ConfiguredComponent,
    type DeclarativePresentationSpec,
} from '@framework/configuration';
import { tenantPath, type AppContext } from '@workspace/scope';
import type { ApplicationInput } from '@company/data-access';
import { lifeDesignDefaults } from '@workspace/shared-life';

/** Product binding: domain-specific display units and the registered reset action only. */
export function LifeProductDesign({
    workspace,
    presentation,
    nodes,
}: {
    workspace: AppContext;
    presentation?: DeclarativePresentationSpec;
    nodes?: readonly ConfiguredComponent[];
}) {
    const { control, setValue } = useFormContext<ApplicationInput>();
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
                const defaults = configuredDefaults(
                    { lifeDesign: { ...lifeDesignDefaults } },
                    configuration,
                    screenId,
                );
                setValue('lifeDesign', defaults.lifeDesign, {
                    shouldDirty: true,
                    shouldValidate: true,
                });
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
            facts={{ form: { currency, course, premiumMethod }, backend: {} }}
            spec={presentation}
        >
            <Stack spacing={1.5}>
                <ConfiguredFormTree
                    nodes={nodes}
                    units={{
                        'field.lifeDesign.singlePremium': currency || undefined,
                        'field.lifeDesign.exchangeRate': foreign ? 'JPY / ' + currency : undefined,
                        'field.lifeDesign.desiredPayment': receiptUnit || undefined,
                    }}
                    runAction={(id) => {
                        if (id !== 'RESET_DESIGN') throw Error('Unregistered Life action: ' + id);
                        void actions.run(id);
                    }}
                />
            </Stack>
        </ConditionalPresentation>
    );
}
