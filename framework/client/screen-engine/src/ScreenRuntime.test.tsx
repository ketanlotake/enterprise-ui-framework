// Input: Test screen definitions, workspace contexts and lifecycle callbacks.
// Flow: Mount entries; exercise START, cancellation, retry and input updates.
// Output: ScreenRuntime regression assertions.

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
    defineScreen,
    noInitialization,
    ScreenRuntime,
    type ScreenProps,
    type ScreenDefinition,
} from './ScreenRuntime';
import { lazyScreen } from './lazy-screen';
import type { WorkspaceContext } from '@framework/contracts';

const workspace: WorkspaceContext = {
    tenantId: 'example-tenant',
    productId: 'example-product',
    userId: 'example-user',
    locale: 'en',
    permissions: [],
};
function deferred<T>() {
    let resolve!: (value: T) => void;
    const promise = new Promise<T>((yes) => {
        resolve = yes;
    });
    return { promise, resolve };
}
function Content({ input, startData }: ScreenProps<string, WorkspaceContext, string>) {
    return (
        <p>
            {input}: {startData}
        </p>
    );
}
describe('mandatory screen START', () => {
    it('requires a START handler at registration', () => {
        expect(() =>
            defineScreen({ id: 'example', Component: Content } as ScreenDefinition<
                string,
                WorkspaceContext,
                string
            >),
        ).toThrow('Screen START required');
    });
    it('renders explicit no-op immediately', () => {
        const definition = defineScreen({
            id: 'example',
            Component: () => <p>Ready now</p>,
            START: noInitialization,
        });
        render(<ScreenRuntime definition={definition} workspace={workspace} input={undefined} />);
        expect(screen.getByText('Ready now')).toBeVisible();
        expect(screen.queryByRole('status')).toBeNull();
    });
    it('loads once per entry, gates the component and keeps data across rerenders', async () => {
        const pending = deferred<string>();
        const START = vi.fn(() => pending.promise);
        const definition = defineScreen({ id: 'example', Component: Content, START });
        const { rerender } = render(
            <ScreenRuntime definition={definition} workspace={workspace} input="first" />,
        );
        expect(screen.getByRole('status')).toBeVisible();
        expect(screen.queryByText('first: result')).toBeNull();
        await waitFor(() => expect(START).toHaveBeenCalledTimes(1));
        await act(async () => pending.resolve('result'));
        expect(screen.getByText('first: result')).toBeVisible();
        rerender(
            <ScreenRuntime definition={definition} workspace={{ ...workspace }} input="second" />,
        );
        expect(screen.getByText('second: result')).toBeVisible();
        expect(START).toHaveBeenCalledTimes(1);
    });
    it('handles errors and explicit retry without exposing raw exceptions', async () => {
        const START = vi
            .fn<() => Promise<string>>()
            .mockRejectedValueOnce(Error('sensitive'))
            .mockResolvedValueOnce('loaded');
        const definition = defineScreen({ id: 'example', Component: Content, START });
        render(<ScreenRuntime definition={definition} workspace={workspace} input="first" />);
        expect(await screen.findByRole('alert')).toHaveTextContent('Unable to initialize');
        expect(screen.queryByText('sensitive')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        expect(await screen.findByText('first: loaded')).toBeVisible();
        expect(START).toHaveBeenCalledTimes(2);
    });
    it('aborts old entries and never displays stale results when scope changes', async () => {
        const first = deferred<string>(),
            second = deferred<string>();
        const START = vi.fn((context: import('./ScreenRuntime').ScreenStartContext<string>) =>
            context.workspace.userId === 'example-user' ? first.promise : second.promise,
        );
        const definition = defineScreen({ id: 'example', Component: Content, START });
        const { rerender } = render(
            <ScreenRuntime definition={definition} workspace={workspace} input="one" />,
        );
        await waitFor(() => expect(START).toHaveBeenCalledTimes(1));
        rerender(
            <ScreenRuntime
                definition={definition}
                workspace={{ ...workspace, userId: 'other-user' }}
                input="two"
            />,
        );
        await waitFor(() => expect(START).toHaveBeenCalledTimes(2));
        expect(START.mock.calls[0]?.[0].signal.aborted).toBe(true);
        await act(async () => first.resolve('stale'));
        expect(screen.queryByText(/stale/)).toBeNull();
        await act(async () => second.resolve('fresh'));
        expect(screen.getByText('two: fresh')).toBeVisible();
    });
    it('preloads only modules, invoking the real lazy START on entry', async () => {
        const START = vi.fn(async () => 'loaded');
        const definition = defineScreen({ id: 'example', Component: Content, START });
        const lazy = lazyScreen('example', async () => definition);
        await lazy.preload();
        expect(START).not.toHaveBeenCalled();
        render(<ScreenRuntime definition={lazy.definition} workspace={workspace} input="first" />);
        expect(await screen.findByText('first: loaded')).toBeVisible();
        expect(START).toHaveBeenCalledTimes(1);
    });
});

import { AppButton, ComponentConfigurationProvider } from '@framework/design-system';
it('lazy START presentation uses previous input and entry result without rerunning START', async () => {
    const START = vi.fn(async () => ({ available: true }));
    const definition = defineScreen({
        id: 'example',
        Component: (
            _: ScreenProps<{ show: boolean }, WorkspaceContext, { available: boolean }>,
        ) => <AppButton configId="action.continue">Continue</AppButton>,
        START,
        presentation: {
            ids: ['action.continue'],
            rules: [
                {
                    when: ({ input, startData }) => input.show && startData.available,
                    components: { 'action.continue': { label: 'Ready to continue' } },
                },
            ],
        },
    });
    const loaded = lazyScreen('example', async () => definition);
    const configuration = { 'example.action.continue': { label: 'Default' } };
    const renderEntry = (show: boolean) => (
        <ComponentConfigurationProvider screenId="example" configuration={configuration}>
            <ScreenRuntime definition={loaded.definition} workspace={workspace} input={{ show }} />
        </ComponentConfigurationProvider>
    );
    const { rerender } = render(renderEntry(true));
    expect(await screen.findByRole('button', { name: 'Ready to continue' })).toBeVisible();
    rerender(renderEntry(false));
    expect(await screen.findByRole('button', { name: 'Default' })).toBeVisible();
    expect(START).toHaveBeenCalledTimes(1);
});
