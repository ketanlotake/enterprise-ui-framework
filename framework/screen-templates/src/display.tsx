'use client';
// Input: Comparison columns/rows or timeline entries.
// Flow: Map data to display structures without interpreting business meaning.
// Output: Comparison table or timeline React elements.

import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';

export type ComparisonColumn = { id: string; label: ReactNode };
export type ComparisonRow = {
    id: string;
    label: ReactNode;
    cells: Readonly<Record<string, ReactNode>>;
};
export type TimelineEntry = {
    id: string;
    title: ReactNode;
    time?: ReactNode;
    description?: ReactNode;
};
export function ComparisonTable({
    label,
    attributeLabel,
    columns,
    rows,
    missing = '—',
}: {
    label: string;
    attributeLabel: ReactNode;
    columns: readonly ComparisonColumn[];
    rows: readonly ComparisonRow[];
    missing?: ReactNode;
}) {
    return (
        <Box
            component="table"
            aria-label={label}
            sx={{
                width: '100%',
                borderCollapse: 'collapse',
                '& th, & td': {
                    p: 1.5,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    textAlign: 'start',
                    verticalAlign: 'top',
                    minWidth: 120,
                },
            }}
        >
            <thead>
                <tr>
                    <th scope="col">{attributeLabel}</th>
                    {columns.map((column) => (
                        <th key={column.id} scope="col">
                            {column.label}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.id}>
                        <th scope="row">{row.label}</th>
                        {columns.map((column) => (
                            <td key={column.id}>{row.cells[column.id] ?? missing}</td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </Box>
    );
}
export function Timeline({ entries }: { entries: readonly TimelineEntry[] }) {
    return (
        <Stack component="ol" spacing={2} sx={{ m: 0, pl: 3 }}>
            {entries.map((entry) => (
                <Box
                    component="li"
                    key={entry.id}
                    sx={{ pl: 1, borderLeft: '2px solid', borderColor: 'divider' }}
                >
                    <Typography component="h2" variant="subtitle1">
                        {entry.title}
                    </Typography>
                    {entry.time != null && (
                        <Typography component="div" variant="caption" color="text.secondary">
                            {entry.time}
                        </Typography>
                    )}
                    {entry.description != null && <Box>{entry.description}</Box>}
                </Box>
            ))}
        </Stack>
    );
}
