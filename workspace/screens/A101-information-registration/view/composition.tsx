'use client';
import type { ReactNode } from 'react';
import { useWatch, type Control } from 'react-hook-form';
import { Box, Stack } from '@mui/material';
import { materializeComposition } from '@framework/configuration';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { WorkflowSection, PolicyCard } from '@company/screen-templates';
import {
    CustomerSection,
    AddressSection,
    InsuredPersonInformation,
    AgentInformation,
} from '@company/customer';
import { PaymentSection, type ApplicationVariant } from '@workspace/application-model';
import { panelTitles, type Panel } from '@workspace/application-sections';
import type { ApplicationInput } from '@company/data-access';
import type { RegistrationInput } from './screen';

/** Map the resolved plan to A101's executable section renderers. */
export function createRegistrationSections({
    variant,
    panels,
    openPanel,
}: Pick<RegistrationInput, 'variant' | 'panels' | 'openPanel'>) {
    const renderPanel = (panel: Panel, node: ReactNode) => {
        const Fields = variant.panelExtensions?.[panel]?.Fields;
        return {
            label: panelTitles[panel].title,
            node: (
                <WorkflowSection
                    configId={'section.' + panel}
                    {...panelTitles[panel]}
                    open={panels[panel]}
                    onToggle={() => openPanel(panel)}
                >
                    {node}
                    {Fields && <Fields />}
                </WorkflowSection>
            ),
        };
    };
    const design = variant.design?.input;
    const productRenderers = design
        ? {
              [variant.composition[SCREEN_IDS.registration].find(
                  (section) => section.id === 'section.productFields',
              )!.renderer]: () => ({
                  label: design.label,
                  labelConfigId: design.labelConfigId,
                  node: <design.Component />,
              }),
          }
        : {};
    return materializeComposition(
        variant.composition[SCREEN_IDS.registration].filter((section) => section.id !== 'coverage'),
        {
            ...productRenderers,
            contractor: () =>
                renderPanel(
                    'contractor',
                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: { xs: '1fr', sm: 'minmax(0,1fr) minmax(0,1fr)' },
                            gap: 2,
                            '& > :first-of-type': { gridColumn: '1 / -1' },
                        }}
                    >
                        <CustomerSection />
                        <AddressSection />
                    </Box>,
                ),
            insured: () => renderPanel('insured', <InsuredPersonInformation />),
            agent: () => renderPanel('agent', <AgentInformation />),
            payment: () => renderPanel('payment', <PaymentSection />),
        } satisfies Record<string, () => { label: string; node: ReactNode }>,
    );
}

/** Only this card subscribes to the coverage field; typing in other sections does not update it. */
export function RegistrationPolicy({
    control,
    variant,
}: {
    control: Control<ApplicationInput>;
    variant: ApplicationVariant;
}) {
    const coverage = useWatch({ control, name: 'coverage' });
    const { Coverage, Extra } = variant;
    return (
        <PolicyCard
            title={variant.title}
            subtitle={variant.coverageTitle}
            valueLabel="Selected coverage"
            value={coverage ? variant.coverageLabel(coverage) : 'Not selected'}
        >
            <Stack spacing={2}>
                <Coverage options={variant.coverageOptions} />
                {Extra && <Extra />}
            </Stack>
        </PolicyCard>
    );
}
