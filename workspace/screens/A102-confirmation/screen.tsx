'use client';
// Input: Product variant, review state, dispatch callback and scoped context.
// Flow: Initialize review data; render snapshot; coordinate confirmation, mutation and outcomes.
// Output: Confirmation or receipt details UI; typed edit/back/submission outcomes.

import { createApplication, type ApplicationInput } from '@company/data-access';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { scopeKey, tenantPath } from '@workspace/scope';
import type { AppContext } from '@company/platform-context';
import {
    defineScreen,
    useScreenActions,
    ActionRegion,
    type ScreenProps,
} from '@company/screen-engine';
import type { ApplicationVariant } from '../application-workflow/src/model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { WorkflowFrame, WorkflowColumns, WorkflowActions } from '@company/screen-templates';
import { AppButton, useComponentPresentation } from '@company/design-system';
import { Alert, Box, Checkbox, FormControlLabel, Typography } from '@mui/material';
import { ConfirmationPolicy, reviewSectionItems } from '../application-workflow/src/sections';
import {
    APPLICATION_STEPS,
    canSubmit,
    type ReviewState,
    type ApplicationEvent,
} from '../application-workflow/src/workflow';
// Contract: the workflow supplies a validated review snapshot and event callback.
type Input = {
    variant: ApplicationVariant;
    state: Exclude<ReviewState<ApplicationInput>, { step: 'registration' }>;
    submissionUnconfirmed?: boolean;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => void;
};
type StartData = { payment: ApplicationInput['payment'] };
export function ConfirmationScreen({ context, input }: ScreenProps<Input, AppContext, StartData>) {
    // 1. Read the review input and initialize local confirmation state.
    const { variant, state, dispatch } = input;
    const [confirmed, setConfirmed] = useState(false);
    const workspace = context.workspace;
    const cache = useQueryClient();
    // 2. Prepare the API mutation and scoped query invalidation on success.
    const mutation = useMutation({
        mutationFn: (data: ApplicationInput) => createApplication(workspace, data),
        retry: false,
        onSuccess: () => {
            void cache.invalidateQueries({ queryKey: ['customers', ...scopeKey(workspace)] });
        },
    });
    // 3. Guard submission; report the receipt or unconfirmed result to the workflow.
    const actions = useScreenActions({
        SUBMIT: {
            loading: 'screen',
            execute: async (signal) => {
                if (!canSubmit(state, confirmed, mutation.isPending)) return;
                const snapshot = state.snapshot;
                try {
                    const receipt = await mutation.mutateAsync({ ...snapshot });
                    if (!signal.aborted)
                        dispatch({
                            type: 'SUBMISSION_RESULT',
                            result: { status: 'success', receipt },
                            snapshot,
                        });
                } catch (error) {
                    if (!signal.aborted)
                        dispatch({
                            type: 'SUBMISSION_RESULT',
                            result: { status: 'unconfirmed' },
                            snapshot,
                        });
                    throw error;
                }
            },
        },
    });
    // 4. Derive action availability and distinguish review from receipt details.
    const pending = mutation.isPending || actions.busy;
    const complete = state.step === 'completion';
    function edit(sectionId?: string) {
        if (complete || pending || actions.isExecuting()) return;
        dispatch(sectionId ? { type: 'EDIT', sectionId } : { type: 'BACK' });
    }
    const confirmConfig = useComponentPresentation('field.confirmed');
    // 5. Render immutable review data and the controls for the current state.
    return (
        <ActionRegion busy={pending} label="Submitting application…">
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
                <WorkflowColumns
                    sections={reviewSectionItems({
                        variant,
                        data: state.snapshot,
                        edit: complete ? undefined : edit,
                        pending,
                    })}
                    aside={{
                        id: 'coverage',
                        label: 'Coverage',
                        node: (
                            <ConfirmationPolicy
                                variant={variant}
                                data={state.snapshot}
                                onEdit={complete ? undefined : () => edit('coverage')}
                                disabled={pending}
                            />
                        ),
                    }}
                />
                {complete ? (
                    <WorkflowActions>
                        <AppButton
                            configId="action.backToCompletion"
                            variant="outlined"
                            onClick={() => dispatch({ type: 'BACK_TO_COMPLETION' })}
                        >
                            Back to completion
                        </AppButton>
                    </WorkflowActions>
                ) : (
                    <>
                        {(input.submissionUnconfirmed ||
                            mutation.isError ||
                            actions.state.status === 'error') && (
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
// START validates the snapshot; its payment fact drives the declared presentation rule.
export const confirmationDefinition = defineScreen({
    id: SCREEN_IDS.confirmation,
    Component: ConfirmationScreen,
    START: ({ input }) => {
        if (!input.state.snapshot) throw Error('Review snapshot required');
        return { payment: input.state.snapshot.payment };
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
