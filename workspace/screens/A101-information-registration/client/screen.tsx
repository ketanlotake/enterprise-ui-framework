'use client';
import type { AppContext } from '@company/platform-context';
import {
    defineScreen,
    noInitialization,
    ScreenRuntime,
    type ScreenProps,
} from '@company/screen-engine';
import {
    useWorkflowScreen,
    type RegistrationInput,
    type ServerSections,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { APPLICATION_STEPS } from '@workspace/application-workflow';
import { FormProvider } from 'react-hook-form';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '@company/screen-templates';
import { AppButton } from '@company/design-system';
import { Alert, Box } from '@mui/material';
import { useRegistrationActions } from './actions';
import { RegistrationPolicy } from './composition';

export type { RegistrationInput } from '@workspace/application-model';
export function RegistrationScreen({
    input,
}: ScreenProps<RegistrationInput & { sections: ServerSections }, AppContext>) {
    const { methods, variant, invalid, initialSection } = input;
    const actions = useRegistrationActions(input);
    const sections = input.sections;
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
                        prepared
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

/** The server selects this interactive entry and supplies its composed section slots. */
export function RegistrationEntry({ sections }: { sections: ServerSections }) {
    const current = useWorkflowScreen();
    if (current.screenId !== SCREEN_IDS.registration) throw Error('Registration entry mismatch');
    return (
        <ScreenRuntime
            definition={registrationDefinition}
            workspace={current.workspace}
            input={{ ...current.input, sections }}
        />
    );
}

export { RegistrationPanel, RegistrationDesign } from './composition';
