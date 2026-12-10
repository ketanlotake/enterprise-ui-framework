"use client";
import type { ApplicationInput } from '@company/data-access';
import type { AppContext } from '@company/platform-context';
import { defineScreen, type ScreenProps } from '@company/screen-engine';
import type { ApplicationVariant } from '../application-workflow/src/model';
import { SCREEN_IDS } from '../catalogue';
import { WorkflowFrame, PolicyCard } from '@company/screen-templates';
import { AppButton, useComponentPresentation } from '@company/design-system';
import { Box, Stack, Typography } from '@mui/material';
import type { ReviewState } from '../application-workflow/src/workflow';
type Input = { variant:ApplicationVariant; state:Extract<ReviewState<ApplicationInput>,{step:'completion'}>; setShowReceiptDetails:(value:boolean)=>void };
export function CompletionScreen({ input }: ScreenProps<Input,AppContext>) {
    const { variant,state,setShowReceiptDetails } = input;
    const message=useComponentPresentation('message.success');
    return <WorkflowFrame step={3} title="Completion" subtitle={variant.title}>
        <Stack alignItems="center" spacing={3} sx={{ maxWidth: 660, mx: 'auto', textAlign: 'center', py: { xs: 4, sm: 6 } }}>
            <Box aria-hidden="true" sx={{ width: 72, height: 72, borderRadius: 4, display: 'grid', placeItems: 'center', bgcolor: '#eaf2ff', color: 'primary.main', fontSize: 42 }}>✓</Box>
            <Box><Typography component="h2" sx={{ fontSize: { xs: 30, sm: 42 }, fontWeight: 750, letterSpacing: '-.035em' }}>{message?.label??'Application confirmed.'}</Typography><Typography color="text.secondary" sx={{ mt: 1 }}>{message?.description??'Your application has been successfully submitted.'}</Typography></Box>
            <Box sx={{ width: '100%', textAlign: 'left' }}><PolicyCard title={variant.title} subtitle={variant.coverageTitle} valueLabel="Selected coverage" value={variant.coverageLabel(state.snapshot.coverage)}/></Box>
            <Typography color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>Application saved: {state.receiptId}</Typography>
            <AppButton configId="action.details" onClick={() => setShowReceiptDetails(true)} sx={{ minHeight: 48, px: 4, borderRadius: 3 }}>View application details →</AppButton>
        </Stack>
    </WorkflowFrame>;
}
export const completionDefinition = defineScreen({id:SCREEN_IDS.completion,Component:CompletionScreen});
