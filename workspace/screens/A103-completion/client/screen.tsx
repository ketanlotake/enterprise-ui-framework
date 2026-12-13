'use client';
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import { defineScreen, useScreenActions, type ScreenProps } from '@company/screen-engine';
import type { ApplicationVariant } from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { WorkflowFrame, PolicyCard, CompletionBody } from '@company/screen-templates';
import { AppButton, useComponentPresentation } from '@company/design-system';
import { Alert, Box, Typography, alpha } from '@mui/material';
import {
    APPLICATION_STEPS,
    type ReviewState,
    type ApplicationEvent,
} from '@workspace/application-workflow';
type Input = {
    variant: ApplicationVariant;
    state: Extract<ReviewState<ApplicationInput>, { step: 'completion' }>;
    dispatch: (event: ApplicationEvent<ApplicationInput>) => Promise<void>;
};
export function CompletionScreen({ input }: ScreenProps<Input, AppContext>) {
    const { variant, state, dispatch } = input;
    const actions = useScreenActions({
        DETAILS: {
            loading: 'button',
            execute: () => dispatch({ type: 'VIEW_RECEIPT_DETAILS' }),
        },
    });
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
                    sx={(theme) => ({
                        width: 72,
                        height: 72,
                        borderRadius: 1,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: alpha(theme.palette.primary.main, 0.08),
                        color: 'primary.main',
                        fontSize: 42,
                    })}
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
                {actions.state.status === 'error' && (
                    <Alert severity="error">Could not save the workflow position. Try again.</Alert>
                )}
                <AppButton
                    configId="action.details"
                    disabled={actions.busy}
                    onClick={() => void actions.run('DETAILS')}
                    sx={{ px: 4 }}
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
