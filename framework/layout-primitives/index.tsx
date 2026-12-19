'use client';
import { Alert, Box, Paper, Stack, Typography, CircularProgress } from '@mui/material';
import type { ReactNode } from 'react';
import { useComponentPresentation } from '#framework/design-system/index.tsx';
export function FormSection({
    title,
    configId,
    children,
}: {
    title: string;
    configId?: string;
    children: ReactNode;
}) {
    const config = useComponentPresentation(configId);
    return (
        <Paper component="section" variant="outlined" sx={{ p: 3 }}>
            <Stack spacing={2}>
                <Typography variant="h6" component="h2">
                    {config?.label ?? title}
                </Typography>
                {children}
            </Stack>
        </Paper>
    );
}
export function LoadingState() {
    return (
        <Box role="status" aria-label="Loading" sx={{ p: 4, textAlign: 'center' }}>
            <CircularProgress />
        </Box>
    );
}
export function ErrorState({ message }: { message: string }) {
    return <Alert severity="error">{message}</Alert>;
}

export {
    SingleColumn,
    TwoColumn,
    SplitPanel,
    TabbedLayout,
    ResponsiveGrid,
    CenteredLayout,
    LayoutPanel,
} from './layouts';
export type { TabItem } from './layouts';
export { PageFrame, StepFrame, ActionBar, ProgressIndicator } from './frames';
export type { ProgressStage } from './frames';
export { ComparisonTable, Timeline } from './display';
export type { ComparisonColumn, ComparisonRow, TimelineEntry } from './display';
