'use client';
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import { defineScreen, noInitialization, type ScreenProps } from '@company/screen-engine';
import type { ApplicationVariant } from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { APPLICATION_STEPS, type ApplicationEvent } from '@workspace/application-workflow';
import { FormProvider, type UseFormReturn } from 'react-hook-form';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '@company/screen-templates';
import { AppButton } from '@company/design-system';
import { Alert, Box } from '@mui/material';
import type { Panel } from '@workspace/application-sections';
import { useRegistrationActions } from './actions';
import { createRegistrationSections, RegistrationPolicy } from './composition';

export type RegistrationInput = {
    methods: UseFormReturn<ApplicationInput>;
    variant: ApplicationVariant;
    panels: Record<Panel, boolean>;
    invalid: boolean;
    initialSection?: string;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
    openPanel: (panel: Panel) => void;
    setInvalid: (value: boolean) => void;
    setPanels: (value: Record<Panel, boolean>) => void;
};
export function RegistrationScreen({ input }: ScreenProps<RegistrationInput, AppContext>) {
    const { methods, variant, invalid, initialSection } = input;
    const actions = useRegistrationActions(input);
    const sections = createRegistrationSections(input);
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
                            {actions.isLoading('button') ? 'Saving…' : 'Next: Confirmation →'}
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
