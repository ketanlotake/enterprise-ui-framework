// Input: Test action definitions and simulated action invocations.
// Flow: Exercise execution, cancellation and loading coordination.
// Output: Screen action regression assertions.

import { act, renderHook, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ActionRegion, useScreenActions } from './screen-actions';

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
