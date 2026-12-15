'use client';
import type { ApplicationInput } from '@company/data-access';
import type { ConfiguredSummaryField } from '@framework/configuration';
import { useRef, useState } from 'react';
import { tenantPath } from '@workspace/scope';
import type { AppContext } from '@company/platform-context';
import {
    defineScreen,
    ActionRegion,
    ScreenRuntime,
    useScreenActions,
    type ScreenProps,
} from '@company/screen-engine';
import {
    useWorkflowSession,
    useApplicationVariant,
    type ConfirmationInput,
    type RenderedSections,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '@company/screen-templates';
import { AppButton, useComponentPresentation } from '@company/design-system';
import { Alert, Box, Checkbox, FormControlLabel, Typography } from '@mui/material';
import { ConfirmationCoverageSummary, ReviewSectionProvider } from './composition';
import { APPLICATION_STEPS, canSubmit } from '@workspace/application-workflow';
/** Own submission, guarded review edits and mutation status for A102. */
function useConfirmationActions(
    { state, dispatch, submit }: Pick<ConfirmationInput, 'state' | 'dispatch' | 'submit'>,
    confirmed: boolean,
) {
    const editSectionId = useRef<string | undefined>(undefined);
    const actions = useScreenActions({
        BACK: {
            loading: 'screen',
            execute: async () => {
                const sectionId = editSectionId.current;
                await dispatch(sectionId ? { type: 'EDIT', sectionId } : { type: 'BACK' });
            },
        },
        BACK_TO_COMPLETION: {
            loading: 'button',
            execute: () => dispatch({ type: 'BACK_TO_COMPLETION' }),
        },
        SUBMIT: {
            loading: 'screen',
            execute: async (signal) => {
                if (!canSubmit(state, confirmed, false)) return;
                const snapshot = state.snapshot;
                try {
                    await submit(); // Runtime installs committed screen and receipt together.
                } catch (error) {
                    if (!signal.aborted)
                        await dispatch({
                            type: 'SUBMISSION_RESULT',
                            result: { status: 'unconfirmed' },
                            snapshot,
                        });
                    throw error;
                }
            },
        },
    });
    const pending = actions.busy;
    const complete = state.step === 'completion';
    function edit(sectionId?: string) {
        if (complete || pending || actions.isExecuting()) return;
        editSectionId.current = sectionId;
        void actions.run('BACK');
    }
    return { actions, pending, complete, edit };
}

type StartData = { payment: ApplicationInput['payment'] };
function ConfirmationScreen({
    input,
}: ScreenProps<
    ConfirmationInput & {
        sections: RenderedSections;
        summaryFields?: readonly ConfiguredSummaryField[];
    },
    AppContext,
    StartData
>) {
    const { variant, state } = input;
    const [confirmed, setConfirmed] = useState(false);
    const { actions, pending, complete, edit } = useConfirmationActions(input, confirmed);
    const confirmConfig = useComponentPresentation('field.confirmed');
    return (
        <ActionRegion busy={pending && !complete} label="Submitting application…">
            <WorkflowFrame
                step={complete ? 3 : 2}
                steps={APPLICATION_STEPS}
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
                            onClick={() => void actions.run('BACK_TO_COMPLETION')}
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
    sections,
    payment,
    summaryFields,
}: {
    sections: RenderedSections;
    summaryFields?: readonly ConfiguredSummaryField[];
    payment: ApplicationInput['payment'];
}) {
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
                serverPayment: payment,
                summaryFields,
            }}
        />
    );
}

export { ReviewPanel, ReviewDesign } from './composition';
