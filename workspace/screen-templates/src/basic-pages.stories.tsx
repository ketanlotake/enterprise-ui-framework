// Input: Example basic-template props and content.
// Flow: Declare Storybook examples for the basic page patterns.
// Output: Interactive basic-template stories.

import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, Stack, Typography } from '@mui/material';
import {
    BasicScreenTemplate,
    basicTemplateIds,
    ScreenTemplateProvider,
    type BasicTemplateProps,
} from './index';
import { templateDefaults } from '@framework/configuration';

const meta = { title: 'Workspace/Basic screen templates' } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

function Preview({ props, stacked = false }: { props: BasicTemplateProps; stacked?: boolean }) {
    return (
        <ScreenTemplateProvider
            configuration={{
                ...templateDefaults,
                templateId: basicTemplateIds[props.kind],
                sidebarVisible: !stacked,
            }}
        >
            <BasicScreenTemplate {...props} />
        </ScreenTemplateProvider>
    );
}

export const Details: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'details',
                title: 'Record details',
                children: (
                    <Stack spacing={2}>
                        <Typography variant="h6">Record information</Typography>
                        <p>Reference: EX-001</p>
                        <p>Contact: Sample record</p>
                    </Stack>
                ),
                summary: (
                    <>
                        <Typography variant="h6">Status</Typography>
                        <p>Draft</p>
                    </>
                ),
            }}
        />
    ),
};

export const MasterDetail: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'master-detail',
                title: 'Records',
                list: (
                    <Stack spacing={1}>
                        <Typography variant="h6">Records</Typography>
                        <label>
                            Find record <input type="search" />
                        </label>
                        <p>EX-001 — Sample record</p>
                        <p>EX-002 — Sample record</p>
                    </Stack>
                ),
                detail: (
                    <>
                        <Typography variant="h6">Selected record</Typography>
                        <p>EX-001</p>
                        <p>Detail content supplied by the screen.</p>
                    </>
                ),
            }}
        />
    ),
};

export const Selection: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'selection',
                title: 'Select an option',
                filters: (
                    <label>
                        Find option <input type="search" />
                    </label>
                ),
                items: ['A', 'B', 'C'].map((option) => ({
                    id: option,
                    node: (
                        <Stack spacing={1}>
                            <Typography variant="h6">Option {option}</Typography>
                            <p>Option summary</p>
                            <Button disabled variant="contained">
                                Select
                            </Button>
                        </Stack>
                    ),
                })),
            }}
        />
    ),
};

export const Documents: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'documents',
                title: 'Documents',
                documents: (
                    <>
                        <Typography variant="h6">Attached documents</Typography>
                        <p>example.pdf — Sample only</p>
                    </>
                ),
                upload: (
                    <Stack spacing={1}>
                        <Typography variant="h6">Add document</Typography>
                        <label>
                            Select file <input type="file" disabled />
                        </label>
                        <Typography variant="caption">
                            Preview only; no file is uploaded.
                        </Typography>
                    </Stack>
                ),
            }}
        />
    ),
};

const decision: BasicTemplateProps = {
    kind: 'decision',
    title: 'Review request',
    review: (
        <>
            <Typography variant="h6">Request summary</Typography>
            <p>Reference: EX-001</p>
            <p>Awaiting review</p>
        </>
    ),
    decision: (
        <Stack spacing={2}>
            <Typography variant="h6">Decision</Typography>
            <label>
                Comments <textarea />
            </label>
            <Button variant="contained" disabled>
                Approve
            </Button>
            <Button variant="outlined" disabled>
                Return
            </Button>
            <Typography variant="caption">Example actions are disabled.</Typography>
        </Stack>
    ),
};
export const Decision: Story = { render: () => <Preview props={decision} /> };
export const DecisionStacked: Story = { render: () => <Preview props={decision} stacked /> };

export const WorkQueue: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'work-queue',
                title: 'Work queue',
                filters: (
                    <label>
                        Status{' '}
                        <select defaultValue="pending">
                            <option value="pending">Pending</option>
                            <option value="all">All</option>
                        </select>
                    </label>
                ),
                bulkActions: (
                    <Button variant="outlined" disabled>
                        Assign selected
                    </Button>
                ),
                results: (
                    <table style={{ width: '100%', textAlign: 'left' }}>
                        <caption>Example records</caption>
                        <thead>
                            <tr>
                                <th scope="col">Reference</th>
                                <th scope="col">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>EX-001</td>
                                <td>Pending</td>
                            </tr>
                            <tr>
                                <td>EX-002</td>
                                <td>Pending</td>
                            </tr>
                        </tbody>
                    </table>
                ),
            }}
        />
    ),
};

export const Comparison: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'comparison',
                title: 'Compare options',
                columns: [
                    { id: 'a', label: 'Option A' },
                    { id: 'b', label: 'Option B' },
                ],
                rows: [
                    {
                        id: 'price',
                        label: 'Example cost',
                        cells: { a: '100 units', b: '150 units' },
                    },
                    { id: 'feature', label: 'Feature', cells: { a: 'Standard', b: 'Extended' } },
                ],
            }}
        />
    ),
};

export const History: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'history',
                title: 'Record history',
                entries: [
                    {
                        id: '1',
                        title: 'Reviewed',
                        time: 'Example date 2',
                        description: 'Sample review event',
                    },
                    {
                        id: '2',
                        title: 'Created',
                        time: 'Example date 1',
                        description: 'Sample creation event',
                    },
                ],
            }}
        />
    ),
};

export const Report: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'report',
                title: 'Example report',
                filters: (
                    <label>
                        Period{' '}
                        <select defaultValue="month">
                            <option value="month">Month</option>
                        </select>
                    </label>
                ),
                metrics: [
                    {
                        id: 'one',
                        node: (
                            <>
                                <Typography variant="subtitle2">Example count</Typography>
                                <Typography variant="h5">12</Typography>
                            </>
                        ),
                    },
                    {
                        id: 'two',
                        node: (
                            <>
                                <Typography variant="subtitle2">Example total</Typography>
                                <Typography variant="h5">30</Typography>
                            </>
                        ),
                    },
                ],
                content: (
                    <Stack spacing={1}>
                        <Typography variant="h6">Example report content</Typography>
                        <p>Provide an approved chart or result table here.</p>
                        <Typography variant="caption">Synthetic values only.</Typography>
                    </Stack>
                ),
            }}
        />
    ),
};

export const Administration: Story = {
    render: () => (
        <Preview
            props={{
                kind: 'administration',
                title: 'Settings',
                navigation: (
                    <Stack spacing={1}>
                        <Typography variant="h6">Categories</Typography>
                        <p>General</p>
                        <p>Preferences</p>
                    </Stack>
                ),
                settings: (
                    <Stack spacing={2}>
                        <Typography variant="h6">Preferences</Typography>
                        <label>
                            Display name <input defaultValue="Example" />
                        </label>
                        <Button disabled>Save</Button>
                    </Stack>
                ),
            }}
        />
    ),
};
