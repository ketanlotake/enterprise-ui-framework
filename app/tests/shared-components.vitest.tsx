import { test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
    ComponentConfigurationProvider,
    useComponentPresentation,
} from '#framework/design-system/index.tsx';
import { ProgressIndicator, StepFrame } from '#framework/layout-primitives/index.tsx';
import { SharedComponents, type SharedComponentRenderer } from '#app/templates/index.tsx';
import { useScreenActions } from '#framework/screen-engine/index.ts';
import type { ConditionalPresentationSpec } from '#framework/configuration/index.ts';

type Facts = {
    model: { accepted: boolean };
    committedModel: { amount: number };
    backend: { approved: boolean };
};
const scope = { tenantId: 'alpha', productId: 'life' };
const components = [{ id: 'shared.test', renderer: 'test.action' }];
const execute = vi.fn();
function Action({ configId, facts }: { configId: string; facts: Facts }) {
    const config = useComponentPresentation(configId);
    const actions = useScreenActions({
        OPEN: {
            execute: () => {
                execute(facts.committedModel.amount);
            },
            loading: 'button',
        },
    });
    return (
        <button
            disabled={config?.disabled || actions.busy}
            onClick={() => void actions.run('OPEN')}
        >
            {config?.label ?? 'Open'}
        </button>
    );
}
const renderers: Record<string, SharedComponentRenderer<Facts>> = { 'test.action': Action };
const presentation: ConditionalPresentationSpec<Facts> = {
    ids: ['shared.test'],
    optionalVisibility: ['shared.test'],
    rules: [
        {
            when: ({ model, committedModel, backend }) =>
                model.accepted && committedModel.amount > 0 && backend.approved,
            components: { 'shared.test': { label: 'Approved' } },
        },
        {
            when: {
                any: [
                    { path: 'model.accepted', operator: 'equals', value: false },
                    { not: { path: 'backend.approved', operator: 'equals', value: true } },
                ],
            },
            components: { 'shared.test': { visible: false } },
        },
    ],
};
test('shared renderer uses the same typed rules, nested conditions, model and committed/backend facts and action hook', async () => {
    const region = (facts: Facts) => (
        <ComponentConfigurationProvider screenId="test-screen" configuration={{}}>
            <StepFrame
                title="Screen"
                subtitle=""
                maxWidth={800}
                headerAlign="start"
                sharedComponents={
                    <SharedComponents
                        components={components}
                        renderers={renderers}
                        facts={facts}
                        scope={scope}
                        ancestry={['alpha']}
                        presentation={presentation}
                    />
                }
            >
                <p>Screen body</p>
            </StepFrame>
        </ComponentConfigurationProvider>
    );
    const facts = {
        model: { accepted: true },
        committedModel: { amount: 10 },
        backend: { approved: true },
    };
    const view = render(region(facts));
    const action = screen.getByRole('button', { name: 'Approved' });
    expect(
        action.compareDocumentPosition(screen.getByText('Screen body')) &
            Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(action);
    expect(execute).toHaveBeenCalledWith(10);
    view.rerender(region({ ...facts, backend: { approved: false } }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Screen body')).toBeVisible();
    view.rerender(region(facts));
    expect(screen.getByRole('button', { name: 'Approved' })).toBeVisible();
});

test('progress displays explicit skipped status without assuming all earlier stages completed', () => {
    render(
        <ProgressIndicator
            label="Progress"
            stages={[
                { id: 'a', label: 'Entry', status: 'completed' },
                { id: 'b', label: 'Optional', status: 'skipped' },
                { id: 'c', label: 'Review', status: 'current' },
            ]}
        />,
    );
    expect(screen.getByRole('listitem', { name: 'Optional: skipped' })).toHaveAttribute(
        'data-stage-status',
        'skipped',
    );
    expect(screen.getByRole('listitem', { current: 'step' })).toHaveTextContent('Review');
});
