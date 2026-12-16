import { act, renderHook, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
    ActionRegion,
    apiAction,
    resultAction,
    useScreenActions,
    bindScreenActions,
} from './screen-actions';

function deferred() {
    let resolve!: () => void;
    const promise = new Promise<void>((yes) => {
        resolve = yes;
    });
    return { promise, resolve };
}
describe('screen action lifecycle', () => {
    it('locks synchronously and exposes only the selected section loading', async () => {
        const work = deferred();
        const execute = vi.fn(() => work.promise);
        const { result } = renderHook(() =>
            useScreenActions({
                REFRESH: { execute, loading: { type: 'section', target: 'results' } },
            }),
        );
        let first!: Promise<boolean>;
        let duplicate!: Promise<boolean>;
        act(() => {
            first = result.current.run('REFRESH');
            duplicate = result.current.run('REFRESH');
        });
        expect(await duplicate).toBe(false);
        expect(execute).toHaveBeenCalledTimes(1);
        expect(result.current.isLoading('section', 'results')).toBe(true);
        expect(result.current.isLoading('section', 'other')).toBe(false);
        await act(async () => {
            work.resolve();
            expect(await first).toBe(true);
        });
        expect(result.current.state.status).toBe('ready');
    });
    it('reports safe errors and releases the lock for retry', async () => {
        const execute = vi
            .fn<() => Promise<void>>()
            .mockRejectedValueOnce(new Error('private data'))
            .mockResolvedValueOnce(undefined);
        const { result } = renderHook(() => useScreenActions({ RUN: { execute } }));
        await act(async () => {
            expect(await result.current.run('RUN')).toBe(false);
        });
        expect(result.current.state).toEqual({ status: 'error', action: 'RUN' });
        await act(async () => {
            expect(await result.current.run('RUN')).toBe(true);
        });
        expect(result.current.busy).toBe(false);
    });
    it('isolates mounted controllers and aborts obsolete actions', async () => {
        const work = deferred();
        let signal: AbortSignal | undefined;
        const first = renderHook(() =>
            useScreenActions({
                RUN: {
                    execute: (s: AbortSignal) => {
                        signal = s;
                        return work.promise;
                    },
                },
            }),
        );
        const other = renderHook(() =>
            useScreenActions({ RUN: { execute: () => undefined, loading: 'none' } }),
        );
        let pending!: Promise<boolean>;
        act(() => {
            pending = first.result.current.run('RUN');
        });
        expect(first.result.current.isLoading('button')).toBe(true);
        expect(other.result.current.busy).toBe(false);
        await act(async () => {
            expect(await other.result.current.run('RUN')).toBe(true);
        });
        first.unmount();
        expect(signal?.aborted).toBe(true);
        work.resolve();
        expect(await pending).toBe(false);
    });
    it('shows an accessible status and preserves regional content', () => {
        const { rerender } = render(
            <ActionRegion busy label="Refreshing">
                <div>Existing results</div>
            </ActionRegion>,
        );
        expect(screen.getByRole('status')).toHaveTextContent('Refreshing');
        expect(screen.getByText('Existing results')).toBeVisible();
        rerender(
            <ActionRegion busy={false}>
                <div>Existing results</div>
            </ActionRegion>,
        );
        expect(screen.queryByRole('status')).toBeNull();
    });
});

it('returns typed results and suppresses obsolete read updates', async () => {
    let finishFirst!: (value: number) => void;
    let finishSecond!: (value: number) => void;
    const first = new Promise<number>((resolve) => {
        finishFirst = resolve;
    });
    const second = new Promise<number>((resolve) => {
        finishSecond = resolve;
    });
    const execute = vi
        .fn<(signal: AbortSignal) => Promise<number>>()
        .mockReturnValueOnce(first)
        .mockReturnValueOnce(second);
    const apply = vi.fn<(value: number) => void>();
    const { result } = renderHook(() =>
        useScreenActions({
            LOOKUP: resultAction({ execute, apply, mode: 'latest-read' }),
            SAVE: { execute: async () => 'saved' },
        }),
    );
    let old!: ReturnType<typeof result.current.runResult<'LOOKUP'>>;
    let latest!: ReturnType<typeof result.current.runResult<'LOOKUP'>>;
    await act(async () => {
        old = result.current.runResult('LOOKUP');
        latest = result.current.runResult('LOOKUP');
        expect(await result.current.runResult('SAVE')).toEqual({ status: 'busy' });
    });
    expect(execute.mock.calls[0]?.[0].aborted).toBe(true);
    await act(async () => {
        finishSecond(42);
        expect(await latest).toEqual({ status: 'success', value: 42 });
        finishFirst(9);
        expect(await old).toEqual({ status: 'obsolete' });
    });
    expect(apply.mock.calls).toEqual([[42]]);
});

it('invalidated dependency discards result without turning it into an API error', async () => {
    let current = true;
    const apply = vi.fn();
    const work = deferred();
    const { result } = renderHook(() =>
        useScreenActions({
            READ: resultAction({ execute: () => work.promise, apply, isCurrent: () => current }),
        }),
    );
    let pending!: Promise<unknown>;
    act(() => {
        pending = result.current.runResult('READ');
    });
    current = false;
    await act(async () => {
        work.resolve();
        expect(await pending).toEqual({ status: 'obsolete' });
    });
    expect(apply).not.toHaveBeenCalled();
    expect(result.current.state.status).toBe('ready');
});

it('read cancellation cannot cancel an active write', async () => {
    const work = deferred();
    let signal!: AbortSignal;
    const { result } = renderHook(() =>
        useScreenActions({
            SAVE: {
                execute: (s: AbortSignal) => {
                    signal = s;
                    return work.promise;
                },
            },
        }),
    );
    let pending!: Promise<boolean>;
    act(() => {
        pending = result.current.run('SAVE');
        result.current.cancelRead('SAVE');
    });
    expect(signal.aborted).toBe(false);
    await act(async () => {
        work.resolve();
        expect(await pending).toBe(true);
    });
});

it('ignores a failed read after its dependency changes but reports a current failure', async () => {
    let current = true;
    let fail!: (reason: Error) => void;
    const work = new Promise<number>((_, reject) => {
        fail = reject;
    });
    const apply = vi.fn();
    const execute = vi
        .fn<(signal: AbortSignal) => Promise<number>>()
        .mockReturnValueOnce(work)
        .mockRejectedValueOnce(new Error('current failure'));
    const { result } = renderHook(() =>
        useScreenActions({
            READ: resultAction({ execute, apply, isCurrent: () => current }),
        }),
    );
    let pending!: ReturnType<typeof result.current.runResult<'READ'>>;
    act(() => {
        pending = result.current.runResult('READ');
    });
    current = false;
    await act(async () => {
        fail(new Error('outdated failure'));
        expect(await pending).toEqual({ status: 'obsolete' });
    });
    expect(result.current.state.status).toBe('ready');
    expect(apply).not.toHaveBeenCalled();
    current = true;
    await act(async () => {
        expect(await result.current.runResult('READ')).toEqual({ status: 'error' });
    });
    expect(result.current.state).toEqual({ status: 'error', action: 'READ' });
});

it('times out a non-cooperative read, ignores late data and releases the controller', async () => {
    vi.useFakeTimers();
    try {
        const work = deferred();
        const apply = vi.fn();
        const execute = vi
            .fn<(signal: AbortSignal) => Promise<void>>()
            .mockReturnValueOnce(work.promise)
            .mockResolvedValueOnce(undefined);
        const { result } = renderHook(() =>
            useScreenActions({
                READ: resultAction({ execute, apply, mode: 'latest-read', timeoutMs: 50 }),
            }),
        );
        let pending!: ReturnType<typeof result.current.runResult<'READ'>>;
        act(() => {
            pending = result.current.runResult('READ');
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(50);
            expect(await pending).toEqual({ status: 'error' });
        });
        expect(execute.mock.calls[0]?.[0].aborted).toBe(true);
        expect(result.current.busy).toBe(false);
        act(() => result.current.clearError('READ'));
        expect(result.current.state.status).toBe('ready');
        await act(async () => {
            work.resolve();
            await work.promise;
        });
        expect(apply).not.toHaveBeenCalled();
        await act(async () => {
            expect(await result.current.run('READ')).toBe(true);
        });
        expect(apply).toHaveBeenCalledTimes(1);
    } finally {
        vi.useRealTimers();
    }
});

it('cancelled reads settle even if an adapter ignores the signal', async () => {
    const work = deferred();
    const { result } = renderHook(() =>
        useScreenActions({ READ: { execute: () => work.promise, mode: 'latest-read' } }),
    );
    let pending!: Promise<boolean>;
    act(() => {
        pending = result.current.run('READ');
        result.current.cancelRead('READ');
    });
    expect(await pending).toBe(false);
    expect(result.current.state.status).toBe('ready');
    work.resolve();
});

it('action definitions bind only registered handlers and retain read execution mode', () => {
    const execute = () => 'value';
    const definitions = { LOAD: { handler: 'load', loading: 'screen' } } as const;
    const handlers = { load: { execute, mode: 'latest-read' } } as const;
    const bound = bindScreenActions(definitions, handlers);
    expect(bound.LOAD).toEqual({ execute, mode: 'latest-read', loading: 'screen' });
    expect(() => bindScreenActions(definitions, {} as typeof handlers)).toThrow(/Unregistered/);
});

describe('typed API action binding', () => {
    it('captures the current input, maps the response and applies only the mapped output', async () => {
        let field = 'first';
        const api = vi.fn(async (input: { customer: string }) => ({
            full_name: input.customer.toUpperCase(),
            internal: 'ignored',
        }));
        const apply = vi.fn<(value: { name: string }) => void>();
        const { result } = renderHook(() =>
            useScreenActions({
                LOOKUP: apiAction({
                    api,
                    input: () => ({ customer: field }),
                    mapResponse: (response) => ({ name: response.full_name }),
                    apply,
                }),
            }),
        );
        field = 'second';
        await act(async () => {
            expect(await result.current.runResult('LOOKUP')).toEqual({
                status: 'success',
                value: { name: 'SECOND' },
            });
        });
        expect(api).toHaveBeenCalledWith({ customer: 'second' }, expect.anything());
        expect(apply).toHaveBeenCalledOnce();
        expect(apply).toHaveBeenCalledWith({ name: 'SECOND' });
    });

    it('supports direct binding and does not map or apply aborted responses', async () => {
        const direct = vi.fn<(value: number) => void>();
        const action = apiAction({
            api: async (n: number) => n * 2,
            input: () => 2,
            apply: direct,
        });
        expect(await action.execute(new AbortController().signal)).toBe(4);
        expect(direct).toHaveBeenCalledWith(4);
        const work = deferred();
        const mapResponse = vi.fn(() => 1);
        const apply = vi.fn();
        const { result, unmount } = renderHook(() =>
            useScreenActions({
                READ: apiAction({
                    api: async () => work.promise,
                    input: () => undefined,
                    mapResponse,
                    apply,
                    mode: 'latest-read',
                }),
            }),
        );
        let run!: Promise<boolean>;
        act(() => {
            run = result.current.run('READ');
        });
        unmount();
        work.resolve();
        expect(await run).toBe(false);
        expect(mapResponse).not.toHaveBeenCalled();
        expect(apply).not.toHaveBeenCalled();
    });

    it('never applies a response after the screen invalidates its input or a mapper fails', async () => {
        const apply = vi.fn();
        const stale = apiAction({
            api: async () => 5,
            input: () => undefined,
            isCurrent: () => false,
            apply,
        });
        await expect(stale.execute(new AbortController().signal)).rejects.toBeDefined();
        const invalid = apiAction({
            api: async () => 5,
            input: () => undefined,
            mapResponse: () => {
                throw Error('Invalid UI result');
            },
            apply,
        });
        await expect(invalid.execute(new AbortController().signal)).rejects.toBeDefined();
        expect(apply).not.toHaveBeenCalled();
    });
});
