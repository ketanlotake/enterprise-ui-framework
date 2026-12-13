'use client';
// Input: Completion state with receipt, product variant and dispatch callback.
// Flow: START checks receipt; content resolves message and coverage from the saved snapshot.
// Output: Completion UI and VIEW_RECEIPT_DETAILS outcome.

import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import { defineScreen, type ScreenProps } from '@company/screen-engine';
import type { ApplicationVariant } from '../application-workflow/src/model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { WorkflowFrame, PolicyCard, CompletionBody } from '@company/screen-templates';
import { AppButton, useComponentPresentation } from '@company/design-system';
import { Box, Typography } from '@mui/material';
import {
    APPLICATION_STEPS,
    type ReviewState,
    type ApplicationEvent,
} from '../application-workflow/src/workflow';
type Input = {
    variant: ApplicationVariant;
    state: Extract<ReviewState<ApplicationInput>, { step: 'completion' }>;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => void;
};
export function CompletionScreen({ input }: ScreenProps<Input, AppContext>) {
    const { variant, state, dispatch } = input;
    const message = useComponentPresentation('message.success');
    return (
        <WorkflowFrame
            step={3}
            steps={APPLICATION_STEPS}
            title="Completion"
            subtitle={variant.title}
        >
            <CompletionBody>
                <Box
                    aria-hidden="true"
                    sx={{
                        width: 72,
                        height: 72,
                        borderRadius: 4,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: '#eaf2ff',
                        color: 'primary.main',
                        fontSize: 42,
                    }}
                >
                    ✓
                </Box>
                <Box>
                    <Typography
                        component="h2"
                        sx={{
                            fontSize: { xs: 30, sm: 42 },
                            fontWeight: 750,
                            letterSpacing: '-.035em',
                        }}
                    >
                        {message?.label ?? 'Application confirmed.'}
                    </Typography>
                    <Typography color="text.secondary" sx={{ mt: 1 }}>
                        {message?.description ??
                            'Your application has been successfully submitted.'}
                    </Typography>
                </Box>
                <Box sx={{ width: '100%', textAlign: 'left' }}>
                    <PolicyCard
                        title={variant.title}
                        subtitle={variant.coverageTitle}
                        valueLabel="Selected coverage"
                        value={variant.coverageLabel(state.snapshot.coverage)}
                    />
                </Box>
                <Typography color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                    Application saved: {state.receiptId}
                </Typography>
                <AppButton
                    configId="action.details"
                    onClick={() => dispatch({ type: 'VIEW_RECEIPT_DETAILS' })}
                    sx={{ minHeight: 48, px: 4, borderRadius: 3 }}
                >
                    View application details →
                </AppButton>
            </CompletionBody>
        </WorkflowFrame>
    );
}
export const completionDefinition = defineScreen({
    id: SCREEN_IDS.completion,
    Component: CompletionScreen,
    START: ({ input }) => {
        if (!input.state.receiptId.trim()) throw Error('Receipt required');
    },
});
