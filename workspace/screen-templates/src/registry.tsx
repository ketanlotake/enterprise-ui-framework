'use client';
// Input: Resolved template selection and template-specific React props.
// Flow: Look up registered template; check its kind; select the matching implementation.
// Output: Rendered workflow, page, search, completion or basic template.

import type { ComponentType, ComponentProps } from 'react';
import { Box } from '@mui/material';
import { useScreenConfiguration, useComponentPresentation } from '@framework/design-system';
import { orderTemplateSections } from '@framework/configuration';
import { BaseWorkflowFrame, BaseWorkflowActions } from './WorkflowLayout';
import { TwoColumn, SingleColumn, Tabbed, type LayoutProps, type TemplateSection } from './layouts';
import {
    StandardPage,
    CompactPage,
    StackedSearch,
    SideFilterSearch,
    CenteredCompletion,
    WideCompletion,
    type PageProps,
    type SearchProps,
    type CompletionProps,
} from './pages';
import { useScreenTemplate } from './context';
import { BasicPage, basicTemplateIds, type BasicTemplateProps } from './basic-pages';
type FrameProps = ComponentProps<typeof BaseWorkflowFrame>;
type ActionsProps = ComponentProps<typeof BaseWorkflowActions>;
type WorkflowRegistration = {
    kind: 'workflow';
    Frame: ComponentType<FrameProps>;
    Columns: ComponentType<LayoutProps>;
    Actions: ComponentType<ActionsProps>;
    deferInactiveSections?: boolean;
};
type CompletionRegistration = {
    kind: 'completion';
    Frame: ComponentType<FrameProps>;
    Body: ComponentType<CompletionProps>;
    Actions: ComponentType<ActionsProps>;
};
type PageRegistration = { kind: 'page'; Page: ComponentType<PageProps> };
type SearchRegistration = { kind: 'search'; Search: ComponentType<SearchProps> };
type BasicRegistration = { kind: 'basic'; pattern: BasicTemplateProps['kind'] };
type Registration =
    | WorkflowRegistration
    | CompletionRegistration
    | PageRegistration
    | SearchRegistration
    | BasicRegistration;
const workflow = (
    Columns: ComponentType<LayoutProps>,
    deferInactiveSections = false,
): WorkflowRegistration =>
    Object.freeze({
        kind: 'workflow',
        Frame: BaseWorkflowFrame,
        Columns,
        Actions: BaseWorkflowActions,
        deferInactiveSections,
    });
/** Workspace-owned typed renderer registry. New implementations can replace any compatible slot. */
const registry: Readonly<Record<string, Registration>> = Object.freeze({
    'registration-two-column': workflow(TwoColumn),
    'registration-single-column': workflow(SingleColumn),
    'registration-tabbed': workflow(Tabbed, true),
    'confirmation-two-column': workflow(TwoColumn),
    'confirmation-single-column': workflow(SingleColumn),
    'confirmation-tabbed': workflow(Tabbed),
    'completion-centered': Object.freeze({
        kind: 'completion',
        Frame: BaseWorkflowFrame,
        Body: CenteredCompletion,
        Actions: BaseWorkflowActions,
    }),
    'completion-wide': Object.freeze({
        kind: 'completion',
        Frame: BaseWorkflowFrame,
        Body: WideCompletion,
        Actions: BaseWorkflowActions,
    }),
    'dashboard-standard': Object.freeze({ kind: 'page', Page: StandardPage }),
    'dashboard-compact': Object.freeze({ kind: 'page', Page: CompactPage }),
    'search-stacked': Object.freeze({ kind: 'search', Search: StackedSearch }),
    'search-side-filter': Object.freeze({ kind: 'search', Search: SideFilterSearch }),
    [basicTemplateIds.details]: Object.freeze({ kind: 'basic', pattern: 'details' }),
    [basicTemplateIds['master-detail']]: Object.freeze({ kind: 'basic', pattern: 'master-detail' }),
    [basicTemplateIds.selection]: Object.freeze({ kind: 'basic', pattern: 'selection' }),
    [basicTemplateIds.documents]: Object.freeze({ kind: 'basic', pattern: 'documents' }),
    [basicTemplateIds.decision]: Object.freeze({ kind: 'basic', pattern: 'decision' }),
    [basicTemplateIds['work-queue']]: Object.freeze({ kind: 'basic', pattern: 'work-queue' }),
    [basicTemplateIds.comparison]: Object.freeze({ kind: 'basic', pattern: 'comparison' }),
    [basicTemplateIds.history]: Object.freeze({ kind: 'basic', pattern: 'history' }),
    [basicTemplateIds.report]: Object.freeze({ kind: 'basic', pattern: 'report' }),
    [basicTemplateIds.administration]: Object.freeze({ kind: 'basic', pattern: 'administration' }),
});
export const registeredTemplateIds = Object.freeze(Object.keys(registry));
function get(id: string, fallback: string) {
    const key = id || fallback;
    const entry = Object.hasOwn(registry, key) ? registry[key] : undefined;
    if (!entry) throw Error('Unregistered workspace template: ' + key);
    return entry;
}
export function WorkflowFrame(props: FrameProps) {
    const template = useScreenTemplate(),
        entry = get(template.templateId, 'registration-two-column');
    if (entry.kind !== 'workflow' && entry.kind !== 'completion')
        throw Error('Incompatible workflow template');
    const Frame = entry.Frame;
    return <Frame {...props} />;
}
export function WorkflowActions(props: ActionsProps) {
    const template = useScreenTemplate(),
        entry = get(template.templateId, 'registration-two-column');
    if (entry.kind !== 'workflow' && entry.kind !== 'completion')
        throw Error('Incompatible action template');
    const Actions = entry.Actions;
    return <Actions {...props} />;
}
export function WorkflowColumns({
    sections,
    aside,
    revealAll,
    initialSection,
}: {
    sections: readonly TemplateSection[];
    aside: TemplateSection;
    revealAll?: boolean;
    initialSection?: string;
}) {
    const template = useScreenTemplate(),
        { screenId, configuration } = useScreenConfiguration();
    const layout = useComponentPresentation('layout'),
        entry = get(template.templateId, 'registration-two-column');
    if (entry.kind !== 'workflow') throw Error('Incompatible columns template');
    const items = orderTemplateSections(
        sections,
        template.sectionOrder,
        (id) => configuration[screenId + '.' + id]?.order,
    ).map((s) => ({
        ...s,
        label:
            configuration[screenId + '.' + s.id]?.label ??
            (s.labelConfigId
                ? configuration[screenId + '.' + s.labelConfigId]?.label
                : undefined) ??
            s.label,
    }));
    const Layout = entry.Columns;
    const config =
        layout?.columns === 1 && Layout === TwoColumn
            ? { ...template, sidebarPosition: 'bottom' as const }
            : template;
    return (
        <Box data-template-id={template.templateId || 'registration-two-column'}>
            <Layout
                sections={items}
                aside={aside}
                config={config}
                deferInactiveSections={entry.deferInactiveSections}
                revealAll={revealAll}
                initialSection={initialSection}
            />
        </Box>
    );
}
export function PageTemplate(props: PageProps) {
    const entry = get(useScreenTemplate().templateId, 'dashboard-standard');
    if (entry.kind !== 'page') throw Error('Incompatible page template');
    const Page = entry.Page;
    return <Page {...props} />;
}
export function SearchListTemplate(props: SearchProps) {
    const entry = get(useScreenTemplate().templateId, 'search-stacked');
    if (entry.kind !== 'search') throw Error('Incompatible search template');
    const Search = entry.Search;
    return <Search {...props} />;
}
export function CompletionBody(props: CompletionProps) {
    const entry = get(useScreenTemplate().templateId, 'completion-centered');
    if (entry.kind !== 'completion') throw Error('Incompatible completion template');
    const Body = entry.Body;
    return <Body {...props} />;
}

/** Select a compatible pattern through the existing scoped template registry. */
export function BasicScreenTemplate(props: BasicTemplateProps) {
    const entry = get(useScreenTemplate().templateId, basicTemplateIds[props.kind]);
    if (entry.kind !== 'basic' || entry.pattern !== props.kind)
        throw Error('Incompatible basic screen template');
    return <BasicPage {...props} />;
}
