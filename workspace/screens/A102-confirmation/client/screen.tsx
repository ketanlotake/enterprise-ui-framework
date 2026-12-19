'use client';
import type { ApplicationInput } from '@company/data-access';
import type { ConfiguredSummaryField } from '@framework/configuration';
import type { ScreenConfiguration } from '@workspace/configuration-types';
import { useMemo, useState } from 'react';
import { tenantPath } from '@workspace/scope';
import type { AppContext } from '@company/platform-context';
import {
    defineScreen,
    ActionRegion,
    ScreenRuntime,
    type ScreenProps,
} from '@company/screen-engine';
import {
    useWorkflowSession,
    ApplicationSharedRegion,
    useApplicationVariant,
    type ConfirmationInput,
    type RenderedSections,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '@company/screen-templates';
import { AppButton, useComponentPresentation } from '@company/design-system';
import { Alert, Box, Checkbox, FormControlLabel, Typography } from '@mui/material';
import {
    renderConfirmationSections,
    ConfirmationCoverageSummary,
    ReviewSectionProvider,
} from './composition';
import { useConfirmationActions } from './actions';
type StartData = { payment: ApplicationInput['payment'] };
function ConfirmationScreen({
    input,
}: ScreenProps<
    ConfirmationInput & {
        sections: RenderedSections;
        screenActions: ScreenConfiguration<'A102'>['screenActions'];
        summaryFields?: readonly ConfiguredSummaryField[];
    },
    AppContext,
    StartData
>) {
    const { variant, state } = input;
    const [confirmed, setConfirmed] = useState(false);
    const { actions, pending, complete, edit } = useConfirmationActions(
        input,
        confirmed,
        input.screenActions,
    );
    const confirmConfig = useComponentPresentation('field.confirmed');
    return (
        <ActionRegion busy={pending && !complete} label="Submitting application…">
            <WorkflowFrame
                sharedComponents={
                    <ApplicationSharedRegion
                        screenId={SCREEN_IDS.confirmation}
                        componentData={{ confirmationAccepted: confirmed }}
                    />
                }
                title={complete ? 'Application Details' : 'Confirm Your Information'}
                subtitle={
                    complete
                        ? 'Submitted information for this session.'
                        : 'Please review the details below before submitting your application.'
                }
            >
                <ReviewSectionProvider
                    value={{
                        variant,
                        data: state.snapshot,
                        edit: complete ? undefined : edit,
                        pending,
                    }}
                >
                    <WorkflowColumns
                        sections={input.sections}
                        aside={{
                            id: 'coverage',
                            label: 'Coverage',
                            node: (
                                <ConfirmationCoverageSummary
                                    variant={variant}
                                    data={state.snapshot}
                                    onEdit={complete ? undefined : () => edit('coverage')}
                                    disabled={pending}
                                    summaryFields={input.summaryFields}
                                />
                            ),
                        }}
                    />
                </ReviewSectionProvider>
                {complete && actions.state.status === 'error' && (
                    <Alert severity="error">Could not save the workflow position. Try again.</Alert>
                )}
                {complete ? (
                    <WorkflowActions>
                        <AppButton
                            configId="action.backToCompletion"
                            variant="outlined"
                            disabled={pending}
                            onClick={() => void actions.run('BACK')}
                        >
                            Back to completion
                        </AppButton>
                    </WorkflowActions>
                ) : (
                    <>
                        {(input.submissionUnconfirmed || actions.state.status === 'error') && (
                            <Alert severity="error" sx={{ mt: 2 }}>
                                Submission could not be confirmed. Check whether the application was
                                saved before attempting to submit again.
                            </Alert>
                        )}
                        <WorkflowActions>
                            <Box
                                sx={{
                                    flex: '1 1 300px',
                                    minWidth: 0,
                                    bgcolor: '#fff',
                                    borderRadius: 3,
                                    px: 1.5,
                                }}
                            >
                                <FormControlLabel
                                    control={
                                        <Checkbox
                                            checked={confirmed}
                                            disabled={pending}
                                            onChange={(event) => setConfirmed(event.target.checked)}
                                        />
                                    }
                                    label={
                                        confirmConfig?.label ??
                                        'I confirm that the information provided is accurate.'
                                    }
                                />
                                {confirmConfig?.description && (
                                    <Typography variant="caption" display="block" sx={{ pb: 1 }}>
                                        {confirmConfig.description}
                                    </Typography>
                                )}
                            </Box>
                            <AppButton
                                configId="action.back"
                                type="button"
                                variant="outlined"
                                disabled={pending}
                                onClick={() => edit()}
                            >
                                Back
                            </AppButton>
                            <AppButton
                                configId="action.submit"
                                type="button"
                                disabled={!confirmed || pending}
                                onClick={() => void actions.run('SUBMIT')}
                            >
                                {pending ? 'Submitting…' : variant.submitLabel}
                            </AppButton>
                        </WorkflowActions>
                    </>
                )}
            </WorkflowFrame>
        </ActionRegion>
    );
}
export const confirmationDefinition = defineScreen({
    id: SCREEN_IDS.confirmation,
    Component: ConfirmationScreen,
    START: ({ input }) => {
        if (!input.state.snapshot) throw Error('Review snapshot required');
        if (!input.serverPayment) throw Error('Committed payment frequency required');
        return { payment: input.serverPayment };
    },
    presentation: {
        ancestry: (workspace) => tenantPath(workspace.tenantId),
        ids: ['field.confirmed'],
        rules: [
            {
                when: ({ input, startData }) =>
                    input.state.step === 'confirmation' && startData.payment === 'annual',
                components: {
                    'field.confirmed': {
                        description: 'Review the annual payment frequency before confirming.',
                    },
                },
            },
        ],
    },
});

export function ConfirmationEntry({
    configuration,
    payment,
}: {
    configuration: ScreenConfiguration<'A102'>;
    payment: ApplicationInput['payment'];
}) {
    const sections = useMemo(() => renderConfirmationSections(configuration), [configuration]);
    const summaryFields = configuration.dynamicComponents.find(
        (slot) => slot.id === 'coverage',
    )?.summaryFields;
    const session = useWorkflowSession(SCREEN_IDS.confirmation);
    const variant = useApplicationVariant();
    const state = session.navigation.review;
    if (
        state.step === 'registration' ||
        (state.step === 'completion' && !session.navigation.showReceiptDetails)
    )
        throw Error('Confirmation state mismatch');
    return (
        <ScreenRuntime
            definition={confirmationDefinition}
            workspace={session.workspace}
            input={{
                variant,
                state,
                dispatch: session.dispatch,
                submit: session.submit,
                submissionUnconfirmed: session.navigation.submissionUnconfirmed,
                sections,
                screenActions: configuration.screenActions,
                serverPayment: payment,
                summaryFields,
            }}
        />
    );
}

export { ReviewPanel, ReviewDesign } from './composition';
