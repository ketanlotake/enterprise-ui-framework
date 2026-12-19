'use client';
import type { AppContext } from '#app/configuration/index.ts';
import {
    defineScreen,
    ScreenRuntime,
    bindScreenActions,
    useScreenActions,
    type ScreenProps,
} from '#framework/screen-engine/index.ts';
import {
    useWorkflowSession,
    ApplicationSharedRegion,
    useApplicationVariant,
    type CompletionInput,
} from '#app/processes/application/model.tsx';
import { SCREEN_IDS } from '#app/screens/catalogue/identities.ts';
import { WorkflowFrame, PolicyCard, CompletionBody } from '#app/templates/index.tsx';
import { AppButton, useComponentPresentation } from '#framework/design-system/index.tsx';
import { Alert, Box, Typography, alpha } from '@mui/material';
import type { BrowserScreenConfiguration } from '#app/configuration/snapshot.ts';
type CompletionActions = BrowserScreenConfiguration<'A103'>['screenActions'];
function CompletionScreen({
    input,
}: ScreenProps<CompletionInput & { screenActions: CompletionActions }, AppContext>) {
    const { variant, state, dispatch } = input;
    const actions = useScreenActions(
        bindScreenActions(
            { DETAILS: input.screenActions.DETAILS },
            {
                viewDetails: {
                    execute: () => dispatch({ type: 'DETAILS' }),
                },
            },
        ),
    );
    const message = useComponentPresentation('message.success');
    return (
        <WorkflowFrame
            sharedComponents={<ApplicationSharedRegion screenId={SCREEN_IDS.completion} />}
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
const completionDefinition = defineScreen({
    id: SCREEN_IDS.completion,
    Component: CompletionScreen,
    START: ({ input }) => {
        if (!input.state.receiptId.trim()) throw Error('Receipt required');
    },
});

export function CompletionEntry({ screenActions }: { screenActions: CompletionActions }) {
    const session = useWorkflowSession(SCREEN_IDS.completion);
    const variant = useApplicationVariant();
    const state = session.navigation.review;
    if (state.step !== 'completion' || session.navigation.showReceiptDetails)
        throw Error('Completion state mismatch');
    return (
        <ScreenRuntime
            definition={completionDefinition}
            workspace={session.workspace}
            input={{ variant, state, screenActions, dispatch: session.dispatch }}
        />
    );
}
