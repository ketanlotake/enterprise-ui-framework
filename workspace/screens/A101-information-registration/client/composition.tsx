'use client';
import { useWatch, type Control } from 'react-hook-form';
import { createContext, useContext, type ComponentType } from 'react';
import { type AppContext } from '@workspace/scope';
import { Box, Stack } from '@mui/material';
import { WorkflowSection, PolicyCard } from '@company/screen-templates';
import {
    CustomerSection,
    AddressSection,
    InsuredPersonInformation,
    AgentInformation,
} from '@company/customer';
import {
    PaymentSection,
    type RegistrationInput,
    type ApplicationVariant,
} from '@workspace/application-model';
import { panelTitles, type Panel } from '@workspace/application-sections';
import type { ApplicationInput } from '@company/data-access';

const RegistrationContext = createContext<{
    input: RegistrationInput;
    workspace: AppContext;
} | null>(null);
export const RegistrationProvider = RegistrationContext.Provider;
function useRegistration() {
    const value = useContext(RegistrationContext);
    if (!value) throw Error('Registration provider required');
    return value;
}

function ContractorFields() {
    return (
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
        </Box>
    );
}

const panelContent: Record<Panel, ComponentType> = {
    contractor: ContractorFields,
    insured: InsuredPersonInformation,
    agent: AgentInformation,
    payment: PaymentSection,
};

/** Client island: server chooses the panel and its position, client owns interaction. */
export function RegistrationPanel({ panel }: { panel: Panel }) {
    const { input } = useRegistration();
    const { variant, panels, openPanel } = input;
    const Fields = variant.panelExtensions?.[panel]?.Fields;
    const Content = panelContent[panel];
    return (
        <WorkflowSection
            configId={'section.' + panel}
            {...panelTitles[panel]}
            open={panels[panel]}
            onToggle={() => openPanel(panel)}
        >
            <Content />
            {Fields && <Fields />}
        </WorkflowSection>
    );
}

export function RegistrationDesign() {
    const current = useRegistration();
    const design = current.input.variant.design?.input;
    if (!design) throw Error('Product design required');
    return <design.Component workspace={current.workspace} />;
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
