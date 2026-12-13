'use client';
// Input: Ordered template sections, optional aside and resolved template configuration.
// Flow: Map sections into the configured two-column, single-column or tabbed layout.
// Output: Business workflow content layout.

import type { ReactNode } from 'react';
import { Box, Stack } from '@mui/material';
import { type ResolvedTemplate } from '@framework/configuration';
import {
    SingleColumn as SingleColumnLayout,
    TwoColumn as TwoColumnLayout,
    TabbedLayout,
} from '@framework/screen-templates';
import { SectionExpansionContext } from './context';

export type TemplateSection = {
    id: string;
    label: string;
    node: ReactNode;
    labelConfigId?: string;
};
export type LayoutProps = {
    sections: readonly TemplateSection[];
    aside: TemplateSection;
    config: ResolvedTemplate;
    deferInactiveSections?: boolean;
    revealAll?: boolean;
    initialSection?: string;
};

function Main({ sections }: { sections: readonly TemplateSection[] }) {
    return (
        <Stack spacing={1.5} sx={{ minWidth: 0 }}>
            {sections.map((s) => (
                <Box key={s.id} sx={{ minWidth: 0 }}>
                    {s.node}
                </Box>
            ))}
        </Stack>
    );
}
export function TwoColumn({ sections, aside, config }: LayoutProps) {
    const asideFirst =
        config.sidebarVisible &&
        (config.sidebarPosition === 'left' || config.sidebarPosition === 'top');
    return (
        <TwoColumnLayout
            main={<Main sections={sections} />}
            aside={aside.node}
            position={config.sidebarPosition}
            sideBySide={config.sidebarVisible}
            asideFirst={asideFirst}
            gap={{ xs: 2, md: 3 }}
        />
    );
}
export function SingleColumn({ sections, aside, config }: LayoutProps) {
    const asideFirst =
        config.sidebarVisible &&
        (config.sidebarPosition === 'left' || config.sidebarPosition === 'top');
    return (
        <SingleColumnLayout
            main={<Main sections={sections} />}
            aside={aside.node}
            position={config.sidebarPosition}
            sideBySide={false}
            asideFirst={asideFirst}
            gap={{ xs: 2, md: 3 }}
        />
    );
}
export function Tabbed({
    sections,
    aside,
    config,
    revealAll,
    initialSection,
    deferInactiveSections = false,
}: LayoutProps) {
    const first =
        config.sidebarVisible &&
        (config.sidebarPosition === 'left' || config.sidebarPosition === 'top');
    const items = first ? [aside, ...sections] : [...sections, aside];
    // A workflow decides when every section must be visible, including on invalid review.
    return (
        <SectionExpansionContext.Provider value={true}>
            <TabbedLayout
                items={items}
                label="Application sections"
                initialId={initialSection}
                deferInactive={deferInactiveSections}
                revealAll={revealAll}
            />
        </SectionExpansionContext.Provider>
    );
}
