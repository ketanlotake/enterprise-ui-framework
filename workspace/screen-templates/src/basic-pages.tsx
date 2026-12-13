'use client';
// Input: Discriminated basic-template props containing content and actions.
// Flow: Select the matching page pattern and arrange its content in platform primitives.
// Output: Basic screen layout for the specified pattern.

import type { ReactNode } from 'react';
import { Stack } from '@mui/material';
import {
    LayoutPanel,
    SplitPanel,
    ResponsiveGrid,
    ComparisonTable,
    Timeline,
    type ComparisonColumn,
    type ComparisonRow,
    type TimelineEntry,
} from '@framework/screen-templates';
import { useScreenTemplate } from './context';
import { StandardPage } from './pages';

/** Workspace-owned reusable screen patterns; no business data, permissions or mutations. */
export const basicTemplateIds = Object.freeze({
    details: 'details-standard',
    'master-detail': 'master-detail',
    selection: 'selection-grid',
    documents: 'documents-standard',
    decision: 'decision-review',
    'work-queue': 'work-queue',
    comparison: 'comparison-table',
    history: 'history-timeline',
    report: 'report-standard',
    administration: 'administration-split',
} as const);

export type { ComparisonColumn, ComparisonRow } from '@framework/screen-templates';
export type HistoryEntry = TimelineEntry;
type Common = { title: string; actions?: ReactNode };
export type BasicTemplateProps = Common &
    (
        | { kind: 'details'; children: ReactNode; summary?: ReactNode }
        | { kind: 'master-detail'; list: ReactNode; detail: ReactNode }
        | {
              kind: 'selection';
              items: readonly { id: string; node: ReactNode }[];
              empty?: ReactNode;
              filters?: ReactNode;
          }
        | { kind: 'documents'; documents: ReactNode; upload?: ReactNode }
        | { kind: 'decision'; review: ReactNode; decision: ReactNode }
        | { kind: 'work-queue'; filters: ReactNode; results: ReactNode; bulkActions?: ReactNode }
        | {
              kind: 'comparison';
              columns: readonly ComparisonColumn[];
              rows: readonly ComparisonRow[];
              filters?: ReactNode;
              empty?: ReactNode;
          }
        | {
              kind: 'history';
              entries: readonly HistoryEntry[];
              filters?: ReactNode;
              empty?: ReactNode;
          }
        | {
              kind: 'report';
              content: ReactNode;
              filters?: ReactNode;
              metrics?: readonly { id: string; node: ReactNode }[];
          }
        | { kind: 'administration'; settings: ReactNode; navigation?: ReactNode }
    );

function Panel({ children, scroll = false }: { children: ReactNode; scroll?: boolean }) {
    const { density } = useScreenTemplate();
    return (
        <LayoutPanel compact={density === 'compact'} scroll={scroll}>
            {children}
        </LayoutPanel>
    );
}
function SplitPanels({
    primary,
    secondary,
    equal = false,
}: {
    primary: ReactNode;
    secondary: ReactNode;
    equal?: boolean;
}) {
    const config = useScreenTemplate();
    const asideFirst =
        config.sidebarVisible &&
        (config.sidebarPosition === 'left' || config.sidebarPosition === 'top');
    return (
        <SplitPanel
            main={primary}
            aside={secondary}
            position={config.sidebarPosition}
            sideBySide={config.sidebarVisible}
            asideFirst={asideFirst}
            mainWeight={equal ? 1 : 2}
        />
    );
}

/** Render slots supplied by the numbered screen. That screen owns selection, validation, queries and actions. */
export function BasicPage(props: BasicTemplateProps) {
    let body: ReactNode;
    switch (props.kind) {
        case 'details':
            body =
                props.summary == null ? (
                    <Panel>{props.children}</Panel>
                ) : (
                    <SplitPanels
                        primary={<Panel>{props.children}</Panel>}
                        secondary={<Panel>{props.summary}</Panel>}
                    />
                );
            break;
        case 'master-detail':
            body = (
                <SplitPanels
                    equal
                    primary={<Panel>{props.list}</Panel>}
                    secondary={<Panel>{props.detail}</Panel>}
                />
            );
            break;
        case 'selection':
            body = (
                <Stack spacing={2}>
                    {props.filters != null && <Panel>{props.filters}</Panel>}
                    {props.items.length === 0 ? (
                        <Panel>{props.empty ?? <p>No items available.</p>}</Panel>
                    ) : (
                        <ResponsiveGrid>
                            {props.items.map((item) => (
                                <Panel key={item.id}>{item.node}</Panel>
                            ))}
                        </ResponsiveGrid>
                    )}
                </Stack>
            );
            break;
        case 'documents':
            body =
                props.upload == null ? (
                    <Panel scroll>{props.documents}</Panel>
                ) : (
                    <SplitPanels
                        primary={<Panel scroll>{props.documents}</Panel>}
                        secondary={<Panel>{props.upload}</Panel>}
                    />
                );
            break;
        case 'decision':
            body = (
                <SplitPanels
                    primary={<Panel>{props.review}</Panel>}
                    secondary={<Panel>{props.decision}</Panel>}
                />
            );
            break;
        case 'work-queue':
            body = (
                <Stack spacing={2}>
                    <Panel>{props.filters}</Panel>
                    {props.bulkActions != null && <Panel>{props.bulkActions}</Panel>}
                    <Panel scroll>{props.results}</Panel>
                </Stack>
            );
            break;
        case 'comparison':
            body = (
                <Stack spacing={2}>
                    {props.filters != null && <Panel>{props.filters}</Panel>}
                    <Panel scroll>
                        {props.columns.length === 0 || props.rows.length === 0 ? (
                            (props.empty ?? <p>No comparison data available.</p>)
                        ) : (
                            <ComparisonTable
                                label={props.title}
                                attributeLabel="Attribute"
                                columns={props.columns}
                                rows={props.rows}
                            />
                        )}
                    </Panel>
                </Stack>
            );
            break;
        case 'history':
            body = (
                <Stack spacing={2}>
                    {props.filters != null && <Panel>{props.filters}</Panel>}
                    <Panel>
                        {props.entries.length === 0 ? (
                            (props.empty ?? <p>No history available.</p>)
                        ) : (
                            <Timeline entries={props.entries} />
                        )}
                    </Panel>
                </Stack>
            );
            break;
        case 'report':
            body = (
                <Stack spacing={2}>
                    {props.filters != null && <Panel>{props.filters}</Panel>}
                    {!!props.metrics?.length && (
                        <ResponsiveGrid>
                            {props.metrics.map((metric) => (
                                <Panel key={metric.id}>{metric.node}</Panel>
                            ))}
                        </ResponsiveGrid>
                    )}
                    <Panel scroll>{props.content}</Panel>
                </Stack>
            );
            break;
        case 'administration':
            body =
                props.navigation == null ? (
                    <Panel>{props.settings}</Panel>
                ) : (
                    <SplitPanels
                        primary={<Panel>{props.settings}</Panel>}
                        secondary={<Panel>{props.navigation}</Panel>}
                    />
                );
            break;
    }
    return (
        <StandardPage title={props.title} actions={props.actions}>
            {body}
        </StandardPage>
    );
}
