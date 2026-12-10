"use client";
import { Alert, Box, Paper, Stack, Typography, CircularProgress } from '@mui/material';
import type { ReactNode } from 'react';
import { useComponentPresentation } from '@framework/design-system';
export function PageTemplate({ title, actions, children }: {
    title: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    const config=useComponentPresentation('screen');
    return <Stack spacing={3}><Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h4" component="h1">{config?.label??title}</Typography>{actions}</Stack>{children}</Stack>;
}
export function FormSection({ title, configId, children }: {
    title: string;
    configId?:string;
    children: ReactNode;
}) {
    const config=useComponentPresentation(configId);
    return <Paper component="section" variant="outlined" sx={{ p: 3 }}><Stack spacing={2}><Typography variant="h6" component="h2">{config?.label??title}</Typography>{children}</Stack></Paper>;
}
export function SearchListTemplate({ title, filters, children }: {
    title: string;
    filters: ReactNode;
    children: ReactNode;
}) {
    return <PageTemplate title={title}><Paper sx={{ p: 2 }}>{filters}</Paper><Paper sx={{ overflowX: 'auto' }}>{children}</Paper></PageTemplate>;
}
export function LoadingState() { return <Box role="status" aria-label="Loading" sx={{ p: 4, textAlign: 'center' }}><CircularProgress /></Box>; }
export function ErrorState({ message }: {
    message: string;
}) { return <Alert severity="error">{message}</Alert>; }

export { WorkflowFrame, WorkflowColumns, WorkflowSection, PolicyCard, SummaryRows, WorkflowActions } from './WorkflowLayout';
export type { WorkflowStep, SectionIcon } from './WorkflowLayout';
