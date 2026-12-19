import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
    defineScreen,
    noInitialization,
    ScreenRuntime,
    type ScreenProps,
    type ScreenDefinition,
    type ScreenStartContext,
} from './ScreenRuntime';
import type { WorkspaceContext } from '#framework/contracts/index.ts';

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
});

import { AppButton, ComponentConfigurationProvider } from '#framework/design-system/index.tsx';
it('START presentation uses previous input and entry result without rerunning START', async () => {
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
    const configuration = { 'example.action.continue': { label: 'Default' } };
    const renderEntry = (show: boolean) => (
        <ComponentConfigurationProvider screenId="example" configuration={configuration}>
            <ScreenRuntime definition={definition} workspace={workspace} input={{ show }} />
        </ComponentConfigurationProvider>
    );
    const { rerender } = render(renderEntry(true));
    expect(await screen.findByRole('button', { name: 'Ready to continue' })).toBeVisible();
    rerender(renderEntry(false));
    expect(await screen.findByRole('button', { name: 'Default' })).toBeVisible();
    expect(START).toHaveBeenCalledTimes(1);
});

it('re-enters the same screen for a distinct business entry key', async () => {
    const START = vi.fn(
        async ({ input }: import('./ScreenRuntime').ScreenStartContext<string>) => input,
    );
    const definition = defineScreen({ id: 'example', Component: Content, START });
    const { rerender } = render(
        <ScreenRuntime definition={definition} workspace={workspace} input="first" entryKey={0} />,
    );
    expect(await screen.findByText('first: first')).toBeVisible();
    rerender(
        <ScreenRuntime definition={definition} workspace={workspace} input="second" entryKey={1} />,
    );
    expect(await screen.findByText('second: second')).toBeVisible();
    expect(START).toHaveBeenCalledTimes(2);
});

it('bounds START, permits explicit retry and ignores the original late result', async () => {
    vi.useFakeTimers();
    try {
        const first = deferred<string>();
        const START = vi
            .fn<(context: ScreenStartContext<string>) => Promise<string>>()
            .mockReturnValueOnce(first.promise)
            .mockResolvedValueOnce('fresh');
        const definition = defineScreen({
            id: 'example',
            Component: Content,
            START,
            startTimeoutMs: 50,
        });
        render(<ScreenRuntime definition={definition} workspace={workspace} input="one" />);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(50);
        });
        expect(screen.getByRole('alert')).toHaveTextContent('Unable to initialize');
        expect(START.mock.calls[0]?.[0].signal.aborted).toBe(true);
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
        });
        expect(screen.getByText('one: fresh')).toBeVisible();
        await act(async () => first.resolve('stale'));
        expect(screen.queryByText('one: stale')).toBeNull();
    } finally {
        vi.useRealTimers();
    }
});

it('contains a rendering failure within its screen entry', () => {
    const definition = defineScreen({
        id: 'broken',
        START: noInitialization,
        Component: () => {
            throw Error('private render error');
        },
    });
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
        render(
            <>
                <p>Workspace shell</p>
                <ScreenRuntime definition={definition} workspace={workspace} input={undefined} />
            </>,
        );
        expect(screen.getByText('Workspace shell')).toBeVisible();
        expect(screen.getByRole('alert')).toHaveTextContent('Unable to display this screen');
        expect(screen.queryByText('private render error')).toBeNull();
    } finally {
        error.mockRestore();
    }
});
