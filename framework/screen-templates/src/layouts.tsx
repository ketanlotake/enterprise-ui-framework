'use client';
// Input: Main/aside content, layout positioning, tabs or grid children.
// Flow: Arrange content according to layout props and responsive styling.
// Output: Generic split, tabbed, grid or centered layouts.

import { useId, useState, type ReactNode } from 'react';
import { Box, Paper, Stack, Tab, Tabs } from '@mui/material';

type Position = 'left' | 'right' | 'top' | 'bottom';
type SplitProps = {
    main: ReactNode;
    aside: ReactNode;
    position: Position;
    sideBySide: boolean;
    /** Explicit DOM order: preserve keyboard traversal and mounted slot identity. */
    asideFirst: boolean;
    mainWeight?: 1 | 2 | 3;
    gap?: number | { xs: number; md: number };
};
export function SplitPanel({
    main,
    aside,
    position,
    sideBySide,
    asideFirst,
    mainWeight = 2,
    gap = 2,
}: SplitProps) {
    const columns = sideBySide && (position === 'left' || position === 'right');
    const first = asideFirst
        ? 'minmax(0,1fr) minmax(0,' + mainWeight + 'fr)'
        : 'minmax(0,' + mainWeight + 'fr) minmax(0,1fr)';
    const slots = [
        <Box key="main" sx={{ minWidth: 0 }}>
            {main}
        </Box>,
        <Box key="aside" sx={{ minWidth: 0 }}>
            {aside}
        </Box>,
    ];
    return (
        <Box
            sx={{
                display: 'grid',
                minWidth: 0,
                gap,
                alignItems: 'start',
                gridTemplateColumns: { xs: 'minmax(0,1fr)', md: columns ? first : 'minmax(0,1fr)' },
            }}
        >
            {asideFirst ? [slots[1], slots[0]] : slots}
        </Box>
    );
}
export function TwoColumn(props: SplitProps) {
    return <SplitPanel {...props} />;
}
export function SingleColumn(props: SplitProps) {
    return <SplitPanel {...props} sideBySide={false} />;
}

export type TabItem = { id: string; label: string; node: ReactNode };
/** Caller controls the reveal policy; no form, workflow or screen identity is known here. */
export function TabbedLayout({
    items,
    label,
    initialId,
    deferInactive = false,
    revealAll = false,
}: {
    items: readonly TabItem[];
    label: string;
    initialId?: string;
    deferInactive?: boolean;
    revealAll?: boolean;
}) {
    const id = useId();
    const [selected, setSelected] = useState(() =>
        items.some((item) => item.id === initialId) ? initialId : items[0]?.id,
    );
    const [visited, setVisited] = useState<ReadonlySet<string>>(
        () => new Set(selected ? [selected] : []),
    );
    const active = items.some((item) => item.id === selected) ? selected : items[0]?.id;
    function select(value: string) {
        setSelected(value);
        setVisited((old) => (old.has(value) ? old : new Set([...old, value])));
    }
    return (
        <Stack spacing={2}>
            {!revealAll && items.length > 0 && (
                <Tabs
                    value={active ?? false}
                    onChange={(_, value: string) => select(value)}
                    variant="scrollable"
                    scrollButtons="auto"
                    aria-label={label}
                >
                    {items.map((item) => (
                        <Tab
                            key={item.id}
                            value={item.id}
                            label={item.label}
                            id={id + '-tab-' + item.id}
                            aria-controls={id + '-panel-' + item.id}
                        />
                    ))}
                </Tabs>
            )}
            {items.map((item) => (
                <Box
                    key={item.id}
                    role={revealAll ? undefined : 'tabpanel'}
                    id={id + '-panel-' + item.id}
                    aria-labelledby={revealAll ? undefined : id + '-tab-' + item.id}
                    hidden={!revealAll && active !== item.id}
                    sx={{ minWidth: 0, '&[hidden]': { display: 'none' } }}
                >
                    {!deferInactive || revealAll || active === item.id || visited.has(item.id)
                        ? item.node
                        : null}
                </Box>
            ))}
        </Stack>
    );
}
export function ResponsiveGrid({ children }: { children: ReactNode }) {
    return (
        <Box
            sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: {
                    xs: 'minmax(0,1fr)',
                    sm: 'repeat(2,minmax(0,1fr))',
                    md: 'repeat(3,minmax(0,1fr))',
                },
            }}
        >
            {children}
        </Box>
    );
}
export function CenteredLayout({
    children,
    maxWidth,
    compact = false,
}: {
    children: ReactNode;
    maxWidth: number;
    compact?: boolean;
}) {
    return (
        <Stack
            alignItems="center"
            spacing={compact ? 2 : 3}
            sx={{ maxWidth, mx: 'auto', textAlign: 'center', py: { xs: 4, sm: 6 } }}
        >
            {children}
        </Stack>
    );
}
export function LayoutPanel({
    children,
    compact = false,
    scroll = false,
}: {
    children: ReactNode;
    compact?: boolean;
    scroll?: boolean;
}) {
    return (
        <Paper
            variant="outlined"
            sx={{ minWidth: 0, p: compact ? 1.5 : 2, overflowX: scroll ? 'auto' : undefined }}
        >
            {children}
        </Paper>
    );
}
