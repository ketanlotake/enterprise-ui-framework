// Input: Platform layout props, slots and simulated interactions.
// Flow: Render alternative layouts; exercise tabs and check preserved content/state.
// Output: Generic layout and accessibility regression assertions.

import { test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
    SplitPanel,
    SingleColumn,
    TwoColumn,
    TabbedLayout,
    PageFrame,
    StepFrame,
    ActionBar,
    ComparisonTable,
    Timeline,
} from '@framework/screen-templates';

test('split slots preserve state and DOM order across presentation changes', () => {
    const main = <input aria-label="Primary input" defaultValue="" />,
        aside = <input aria-label="Secondary input" defaultValue="" />;
    const view = render(
        <SplitPanel main={main} aside={aside} position="right" sideBySide asideFirst={false} />,
    );
    fireEvent.change(screen.getByLabelText('Primary input'), {
        target: { value: 'primary draft' },
    });
    fireEvent.change(screen.getByLabelText('Secondary input'), {
        target: { value: 'secondary draft' },
    });
    view.rerender(<SplitPanel main={main} aside={aside} position="left" sideBySide asideFirst />);
    expect(screen.getAllByRole('textbox').map((input) => input.getAttribute('aria-label'))).toEqual(
        ['Secondary input', 'Primary input'],
    );
    expect(screen.getByLabelText('Primary input')).toHaveValue('primary draft');
    expect(screen.getByLabelText('Secondary input')).toHaveValue('secondary draft');
    view.rerender(
        <SplitPanel
            main={main}
            aside={aside}
            position="bottom"
            sideBySide={false}
            asideFirst={false}
        />,
    );
    expect(screen.getAllByRole('textbox')).toHaveLength(2);
    expect(screen.getByLabelText('Primary input')).toHaveValue('primary draft');
    expect(screen.getByLabelText('Secondary input')).toHaveValue('secondary draft');
});

test('single and two column primitives keep both required slots', () => {
    const props = {
        main: <p>Primary content</p>,
        aside: <p>Secondary content</p>,
        position: 'top' as const,
        sideBySide: true,
        asideFirst: true,
    };
    const view = render(<SingleColumn {...props} />);
    expect(screen.getAllByText('Primary content')).toHaveLength(1);
    expect(screen.getAllByText('Secondary content')).toHaveLength(1);
    view.rerender(<TwoColumn {...props} />);
    expect(screen.getAllByText('Primary content')).toHaveLength(1);
    expect(screen.getAllByText('Secondary content')).toHaveLength(1);
});

test('tabs defer unvisited content, preserve edited values and reveal every slot when requested', () => {
    const items = [
        { id: 'one', label: 'First', node: <input aria-label="First field" defaultValue="" /> },
        { id: 'two', label: 'Second', node: <input aria-label="Second field" defaultValue="" /> },
        { id: 'three', label: 'Third', node: <p>Third content</p> },
    ];
    const view = render(
        <TabbedLayout items={items} label="Sections" deferInactive initialId="two" />,
    );
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByLabelText('First field')).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Second field'), { target: { value: 'retained' } });
    fireEvent.click(screen.getByRole('tab', { name: 'First' }));
    fireEvent.change(screen.getByLabelText('First field'), { target: { value: 'edited' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Second' }));
    expect(screen.getByLabelText('Second field')).toHaveValue('retained');
    view.rerender(
        <TabbedLayout items={items} label="Sections" deferInactive initialId="two" revealAll />,
    );
    expect(screen.getByLabelText('First field')).toBeVisible();
    expect(screen.getByLabelText('First field')).toHaveValue('edited');
    expect(screen.getByText('Third content')).toBeVisible();
});

test('page and step frames preserve caller content and expose progress and focus', () => {
    const action = vi.fn();
    const view = render(
        <PageFrame
            title="Records"
            maxWidth={1000}
            headerAlign="start"
            actions={<button onClick={action}>Open</button>}
        >
            <p>Page content</p>
        </PageFrame>,
    );
    expect(screen.getByRole('heading', { name: 'Records' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(action).toHaveBeenCalledTimes(1);
    view.rerender(
        <StepFrame
            title="Review"
            subtitle="Check details"
            progressLabel="Progress"
            steps={['Enter', 'Review', 'Done']}
            step={2}
            maxWidth={1000}
            headerAlign="start"
        >
            <ActionBar sticky align="end">
                <button onClick={action}>Continue</button>
            </ActionBar>
        </StepFrame>,
    );
    expect(screen.getByRole('heading', { name: 'Review' })).toHaveFocus();
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Review');
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(action).toHaveBeenCalledTimes(2);
});

test('generic comparison and timeline display caller-supplied values and ordering', () => {
    const view = render(
        <ComparisonTable
            label="Compare"
            attributeLabel="Property"
            columns={[
                { id: 'b', label: 'B' },
                { id: 'a', label: 'A' },
            ]}
            rows={[{ id: 'r', label: 'Value', cells: { a: '10', b: '20' } }]}
        />,
    );
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
        'Property',
        'B',
        'A',
    ]);
    expect(screen.getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['20', '10']);
    view.rerender(
        <Timeline
            entries={[
                { id: '2', title: 'Second', time: '2' },
                { id: '1', title: 'First', description: 'Example' },
            ]}
        />,
    );
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
        'Second2',
        'FirstExample',
    ]);
});
