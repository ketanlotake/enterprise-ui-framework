'use client';
import { Paper } from '@mui/material';
import type { ReactNode } from 'react';
import { useComponentPresentation } from '#framework/design-system/index.tsx';
import { PageFrame, SplitPanel, CenteredLayout } from '#framework/layout-primitives/index.tsx';
import { useScreenTemplate } from './context';
export type PageProps = {
    title: string;
    actions?: ReactNode;
    sharedComponents?: ReactNode;
    children: ReactNode;
};
function PageBody({
    title,
    actions,
    sharedComponents,
    children,
    compact = false,
}: PageProps & { compact?: boolean }) {
    const config = useComponentPresentation('screen'),
        template = useScreenTemplate();
    return (
        <PageFrame
            title={config?.label ?? title}
            actions={actions}
            templateId={template.templateId}
            headerAlign={template.headerAlign}
            maxWidth={template.maxWidth}
            compact={compact || template.density === 'compact'}
        >
            {sharedComponents}
            {children}
        </PageFrame>
    );
}
export function StandardPage(props: PageProps) {
    return <PageBody {...props} />;
}
export function CompactPage(props: PageProps) {
    return <PageBody {...props} compact />;
}
export type SearchProps = {
    title: string;
    filters: ReactNode;
    sharedComponents?: ReactNode;
    children: ReactNode;
};
export function StackedSearch({ title, filters, sharedComponents, children }: SearchProps) {
    return (
        <PageBody title={title} sharedComponents={sharedComponents}>
            <Paper sx={{ p: 2 }}>{filters}</Paper>
            <Paper sx={{ overflowX: 'auto' }}>{children}</Paper>
        </PageBody>
    );
}
export function SideFilterSearch({ title, filters, sharedComponents, children }: SearchProps) {
    const template = useScreenTemplate();
    const right = template.sidebarVisible && template.sidebarPosition === 'right';
    return (
        <PageBody title={title} sharedComponents={sharedComponents}>
            <SplitPanel
                main={<Paper sx={{ overflowX: 'auto' }}>{children}</Paper>}
                aside={<Paper sx={{ p: 2 }}>{filters}</Paper>}
                position={template.sidebarPosition}
                sideBySide={template.sidebarVisible}
                asideFirst={!(right || template.sidebarPosition === 'bottom')}
                mainWeight={3}
            />
        </PageBody>
    );
}
export type CompletionProps = { children: ReactNode };
function CompletionLayout({ children, wide = false }: CompletionProps & { wide?: boolean }) {
    const template = useScreenTemplate();
    return (
        <CenteredLayout
            maxWidth={wide ? template.maxWidth : Math.min(660, template.maxWidth)}
            compact={template.density === 'compact'}
        >
            {children}
        </CenteredLayout>
    );
}
export function CenteredCompletion(props: CompletionProps) {
    return <CompletionLayout {...props} />;
}
export function WideCompletion(props: CompletionProps) {
    return <CompletionLayout {...props} wide />;
}
