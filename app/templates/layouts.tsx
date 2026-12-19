'use client';
import type { ReactNode } from 'react';
import { Box, Stack } from '@mui/material';
import { type ResolvedTemplate } from '#framework/configuration/index.ts';
import { SplitPanel, TabbedLayout } from '#framework/layout-primitives/index.tsx';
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

function SectionList({ sections }: { sections: readonly TemplateSection[] }) {
    return (
        <Stack spacing={1.5} sx={{ minWidth: 0 }}>
            {sections.map((section) => (
                <Box key={section.id} sx={{ minWidth: 0 }}>
                    {section.node}
                </Box>
            ))}
        </Stack>
    );
}
function renderColumnLayout({ sections, aside, config }: LayoutProps, sideBySide: boolean) {
    const asideFirst =
        config.sidebarVisible &&
        (config.sidebarPosition === 'left' || config.sidebarPosition === 'top');
    return (
        <SplitPanel
            main={<SectionList sections={sections} />}
            aside={aside.node}
            position={config.sidebarPosition}
            sideBySide={sideBySide && config.sidebarVisible}
            asideFirst={asideFirst}
            gap={{ xs: 2, md: 3 }}
        />
    );
}
export function TwoColumn(props: LayoutProps) {
    return renderColumnLayout(props, true);
}
export function SingleColumn(props: LayoutProps) {
    return renderColumnLayout(props, false);
}
export function Tabbed({
    sections,
    aside,
    config,
    revealAll,
    initialSection,
    deferInactiveSections = false,
}: LayoutProps) {
    const isAsideFirst =
        config.sidebarVisible &&
        (config.sidebarPosition === 'left' || config.sidebarPosition === 'top');
    const items = isAsideFirst ? [aside, ...sections] : [...sections, aside];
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
