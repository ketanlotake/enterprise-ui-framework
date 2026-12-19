import { test, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import {
    BasicScreenTemplate,
    basicTemplateIds,
    ScreenTemplateProvider,
    type BasicTemplateProps,
} from '#app/templates/index.tsx';
import { DynamicCompositionExample } from '#app/templates/existing-pages.stories.tsx';
import { resolveTemplateConfiguration, templateDefaults } from '#framework/configuration/index.ts';

const examples: readonly { props: BasicTemplateProps; slots: readonly string[] }[] = [
    {
        props: {
            kind: 'details',
            title: 'Details',
            children: <p>Information slot</p>,
            summary: <p>Summary slot</p>,
        },
        slots: ['Information slot', 'Summary slot'],
    },
    {
        props: {
            kind: 'master-detail',
            title: 'Master detail',
            list: <p>List slot</p>,
            detail: <p>Detail slot</p>,
        },
        slots: ['List slot', 'Detail slot'],
    },
    {
        props: {
            kind: 'selection',
            title: 'Selection',
            filters: <p>Filter slot</p>,
            items: [
                { id: 'one', node: <p>First choice</p> },
                { id: 'two', node: <p>Second choice</p> },
            ],
        },
        slots: ['Filter slot', 'First choice', 'Second choice'],
    },
    {
        props: {
            kind: 'documents',
            title: 'Documents',
            documents: <p>Document list slot</p>,
            upload: <p>Upload slot</p>,
        },
        slots: ['Document list slot', 'Upload slot'],
    },
    {
        props: {
            kind: 'decision',
            title: 'Decision',
            review: <p>Review slot</p>,
            decision: <p>Decision slot</p>,
        },
        slots: ['Review slot', 'Decision slot'],
    },
    {
        props: {
            kind: 'work-queue',
            title: 'Work queue',
            filters: <p>Queue filters</p>,
            results: <p>Queue results</p>,
            bulkActions: <p>Bulk slot</p>,
        },
        slots: ['Queue filters', 'Queue results', 'Bulk slot'],
    },
    {
        props: {
            kind: 'comparison',
            title: 'Comparison',
            columns: [{ id: 'a', label: 'Option A' }],
            rows: [{ id: 'cost', label: 'Cost', cells: { a: 'Example amount' } }],
            filters: <p>Comparison filter</p>,
        },
        slots: ['Option A', 'Cost', 'Example amount', 'Comparison filter'],
    },
    {
        props: {
            kind: 'history',
            title: 'History',
            entries: [
                {
                    id: 'one',
                    title: 'Event title',
                    time: 'Example date',
                    description: 'Event details',
                },
            ],
            filters: <p>History filter</p>,
        },
        slots: ['Event title', 'Example date', 'Event details', 'History filter'],
    },
    {
        props: {
            kind: 'report',
            title: 'Report',
            filters: <p>Report filter</p>,
            metrics: [{ id: 'one', node: <p>Metric slot</p> }],
            content: <p>Report content</p>,
        },
        slots: ['Report filter', 'Metric slot', 'Report content'],
    },
    {
        props: {
            kind: 'administration',
            title: 'Administration',
            settings: <p>Settings slot</p>,
            navigation: <p>Navigation slot</p>,
        },
        slots: ['Settings slot', 'Navigation slot'],
    },
];

for (const { props, slots } of examples) {
    test(
        props.kind +
            ' renders all supplied slots exactly once and scoped layout never drops content',
        () => {
            const configuration = { ...templateDefaults, templateId: basicTemplateIds[props.kind] };
            const view = render(
                <ScreenTemplateProvider configuration={configuration}>
                    <BasicScreenTemplate {...props} />
                </ScreenTemplateProvider>,
            );
            expect(screen.getByRole('heading', { name: props.title })).toBeVisible();
            for (const slot of slots) expect(screen.getAllByText(slot)).toHaveLength(1);
            view.rerender(
                <ScreenTemplateProvider
                    configuration={{ ...configuration, sidebarVisible: false, density: 'compact' }}
                >
                    <BasicScreenTemplate {...props} />
                </ScreenTemplateProvider>,
            );
            for (const slot of slots) expect(screen.getAllByText(slot)).toHaveLength(1);
        },
    );
}

test('master-detail slots retain local input on scoped reorder', () => {
    const config = { ...templateDefaults, templateId: basicTemplateIds['master-detail'] };
    const props = {
        kind: 'master-detail',
        title: 'Records',
        list: <input aria-label="List filter" defaultValue="" />,
        detail: <p>Details</p>,
    } as const;
    const view = render(
        <ScreenTemplateProvider configuration={config}>
            <BasicScreenTemplate {...props} />
        </ScreenTemplateProvider>,
    );
    fireEvent.change(screen.getByLabelText('List filter'), { target: { value: 'Retained' } });
    view.rerender(
        <ScreenTemplateProvider configuration={{ ...config, sidebarPosition: 'left' }}>
            <BasicScreenTemplate {...props} />
        </ScreenTemplateProvider>,
    );
    expect(screen.getByLabelText('List filter')).toHaveValue('Retained');
});

test('selection handles empty content and a caller-owned action', () => {
    const choose = vi.fn();
    const view = render(
        <BasicScreenTemplate
            kind="selection"
            title="Choose"
            items={[]}
            empty={<p>No choices match</p>}
        />,
    );
    expect(screen.getByText('No choices match')).toBeVisible();
    view.rerender(
        <BasicScreenTemplate
            kind="selection"
            title="Choose"
            items={[{ id: 'a', node: <button onClick={choose}>Choose A</button> }]}
        />,
    );
    expect(screen.queryByText('No choices match')).not.toBeInTheDocument();
    expect(choose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Choose A' }));
    expect(choose).toHaveBeenCalledTimes(1);
});

test('decision and header actions belong to the caller and do not run on render', () => {
    const approve = vi.fn(),
        back = vi.fn();
    render(
        <BasicScreenTemplate
            kind="decision"
            title="Review"
            actions={<button onClick={back}>Back</button>}
            review={<p>Review details</p>}
            decision={<button onClick={approve}>Approve</button>}
        />,
    );
    expect(approve).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(approve).toHaveBeenCalledTimes(1);
    expect(back).toHaveBeenCalledTimes(1);
});

test('scoped configuration supports reusable IDs without a placeholder screen', () => {
    const scope = { tenantId: 'child', productId: 'example' };
    const configuration = resolveTemplateConfiguration(
        [
            {
                tenantId: 'parent',
                screens: { example: { density: 'compact', sidebarPosition: 'left' } },
            },
            {
                tenantId: 'child',
                productId: 'example',
                screens: { example: { sidebarVisible: false } },
            },
        ],
        scope,
        ['parent', 'child'],
        'example',
        basicTemplateIds.details,
        [basicTemplateIds.details],
    );
    expect(configuration).toMatchObject({
        templateId: 'details-standard',
        density: 'compact',
        sidebarPosition: 'left',
        sidebarVisible: false,
    });
    render(
        <ScreenTemplateProvider configuration={configuration}>
            <BasicScreenTemplate kind="details" title="Scoped details" summary={<p>Summary</p>}>
                <p>Content</p>
            </BasicScreenTemplate>
        </ScreenTemplateProvider>,
    );
    expect(screen.getByText('Summary')).toBeVisible();
    expect(screen.getByText('Content')).toBeVisible();
});

test('incompatible template ID cannot silently omit required slots', () => {
    const config = { ...templateDefaults, templateId: basicTemplateIds.details };
    expect(() =>
        render(
            <ScreenTemplateProvider configuration={config}>
                <BasicScreenTemplate
                    kind="decision"
                    title="Decision"
                    review={<p>Review</p>}
                    decision={<p>Decision</p>}
                />
            </ScreenTemplateProvider>,
        ),
    ).toThrow('Incompatible basic screen template');
});

test('comparison exposes accessible row and column headers and aligns cells by stable column ID', () => {
    render(
        <BasicScreenTemplate
            kind="comparison"
            title="Compare"
            columns={[
                { id: 'b', label: 'B' },
                { id: 'a', label: 'A' },
            ]}
            rows={[
                { id: 'r', label: 'Cost', cells: { a: '100', b: '200' } },
                { id: 'other', label: 'Other', cells: { a: 'Included' } },
            ]}
        />,
    );
    expect(screen.getByRole('table', { name: 'Compare' })).toBeVisible();
    expect(screen.getAllByRole('columnheader').map((n) => n.textContent)).toEqual([
        'Attribute',
        'B',
        'A',
    ]);
    expect(screen.getAllByRole('cell').map((n) => n.textContent)).toEqual([
        '200',
        '100',
        '—',
        'Included',
    ]);
});
test('history uses caller order and supports empty state', () => {
    const view = render(
        <BasicScreenTemplate
            kind="history"
            title="History"
            entries={[]}
            empty={<p>No events</p>}
        />,
    );
    expect(screen.getByText('No events')).toBeVisible();
    view.rerender(
        <BasicScreenTemplate
            kind="history"
            title="History"
            entries={[
                { id: '2', title: 'Second' },
                { id: '1', title: 'First' },
            ]}
        />,
    );
    expect(screen.getAllByRole('listitem').map((n) => n.textContent)).toEqual(['Second', 'First']);
});

test('runtime replacement selects registered templates and retains parent-owned values', () => {
    render(<DynamicCompositionExample />);
    fireEvent.change(screen.getByLabelText('Shared value'), { target: { value: 'Retained' } });
    fireEvent.click(screen.getByRole('button', { name: 'Switch presentation' }));
    expect(screen.getByText('Extended information')).toBeVisible();
    expect(screen.getByLabelText('Shared value')).toHaveValue('Retained');
    expect(screen.getByText('Required summary')).toBeVisible();
});
