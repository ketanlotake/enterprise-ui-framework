'use client';
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import {
    defineScreen,
    noInitialization,
    useScreenActions,
    type ScreenProps,
} from '@company/screen-engine';
import type { ApplicationVariant } from '../application-workflow/src/model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { APPLICATION_STEPS, type ApplicationEvent } from '../application-workflow/src/workflow';
import { FormProvider, type UseFormReturn } from 'react-hook-form';
import type { ReactNode } from 'react';
import { materializeComposition } from '@framework/configuration';
import {
    WorkflowFrame,
    WorkflowColumns,
    WorkflowSection,
    WorkflowActions,
} from '@company/screen-templates';
import { AppButton } from '@company/design-system';
import { Alert, Box } from '@mui/material';
import {
    CustomerSection,
    AddressSection,
    InsuredPersonInformation,
    AgentInformation,
} from '@company/customer';
import { PaymentSection, applicationDefaults } from '../application-workflow/src/model';
import {
    RegistrationPolicy,
    panelTitles,
    initialPanels,
    type Panel,
} from '../application-workflow/src/sections';
type Input = {
    methods: UseFormReturn<ApplicationInput>;
    variant: ApplicationVariant;
    panels: Record<Panel, boolean>;
    invalid: boolean;
    initialSection?: string;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => void;
    openPanel: (panel: Panel) => void;
    setInvalid: (value: boolean) => void;
    setPanels: (value: Record<Panel, boolean>) => void;
};
export function RegistrationScreen({ input }: ScreenProps<Input, AppContext>) {
    const {
        methods,
        variant,
        panels,
        invalid,
        initialSection,
        dispatch,
        openPanel,
        setInvalid,
        setPanels,
    } = input;
    const review = methods.handleSubmit(
        (data) => {
            setInvalid(false);
            dispatch({ type: 'REGISTRATION_COMPLETED', data });
        },
        () => {
            setPanels({ contractor: true, insured: true, agent: true, payment: true });
            setInvalid(true);
        },
    );
    const actions = useScreenActions({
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
    const sections = materializeComposition(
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
    return (
        <WorkflowFrame
            step={1}
            steps={APPLICATION_STEPS}
            title="Information Registration"
            subtitle="Enter the required information to apply for insurance."
        >
            <FormProvider {...methods}>
                <Box
                    component="form"
                    noValidate
                    onSubmit={(event) => {
                        event.preventDefault();
                        void actions.run('NEXT');
                    }}
                >
                    <WorkflowColumns
                        revealAll={invalid}
                        initialSection={initialSection}
                        sections={sections}
                        aside={{
                            id: 'coverage',
                            label: 'Coverage',
                            node: (
                                <RegistrationPolicy control={methods.control} variant={variant} />
                            ),
                        }}
                    />
                    {invalid && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                            Please complete or correct the required fields before continuing.
                        </Alert>
                    )}
                    {actions.state.status === 'error' && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                            Could not complete the action. Please try again.
                        </Alert>
                    )}
                    <WorkflowActions>
                        <AppButton
                            configId="action.clear"
                            configurableVisibility
                            variant="outlined"
                            type="button"
                            disabled={actions.busy}
                            onClick={() => void actions.run('CLEAR')}
                        >
                            Clear
                        </AppButton>
                        <AppButton configId="action.next" type="submit" disabled={actions.busy}>
                            {actions.isLoading('button') ? 'Validating…' : 'Next: Confirmation →'}
                        </AppButton>
                    </WorkflowActions>
                </Box>
            </FormProvider>
        </WorkflowFrame>
    );
}
export const registrationDefinition = defineScreen({
    id: SCREEN_IDS.registration,
    Component: RegistrationScreen,
    START: noInitialization,
});
