'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, CircularProgress } from '@mui/material';

export type ActionLoading =
    'none' | 'button' | 'screen' | Readonly<{ type: 'section'; target: string }>;
export type ScreenAction = Readonly<{
    execute: (signal: AbortSignal) => unknown;
    /** Only explicitly read-only actions may supersede a previous execution. */
    mode?: 'latest-read';
    loading?: ActionLoading;
}>;
export type ActionResult<T> =
    { status: 'success'; value: T } | { status: 'busy' | 'obsolete' | 'error' };

class ObsoleteActionResult extends Error {}

/** Run a validated read or operation and apply its result only while relevant. */
export function resultAction<T>(options: {
    execute: (signal: AbortSignal) => Promise<T>;
    apply: (value: T) => void;
    isCurrent?: () => boolean;
    loading?: ActionLoading;
    mode?: 'latest-read';
}) {
    return {
        loading: options.loading,
        mode: options.mode,
        async execute(signal: AbortSignal): Promise<T> {
            let value: T;
            try {
                value = await options.execute(signal);
            } catch (error) {
                if (signal.aborted || options.isCurrent?.() === false)
                    throw new ObsoleteActionResult();
                throw error;
            }
            if (signal.aborted || options.isCurrent?.() === false) throw new ObsoleteActionResult();
            options.apply(value);
            return value;
        },
    };
}

type ActionState<K extends string> =
    | { status: 'ready' }
    | { status: 'executing'; action: K; loading: ActionLoading }
    | { status: 'error'; action: K };

/** One in-flight action per mounted controller; no module-global user state. */
export function useScreenActions<A extends Readonly<Record<string, ScreenAction>>>(actions: A) {
    type K = Extract<keyof A, string>;
    const active = useRef<{ controller: AbortController; id: K; read: boolean } | null>(null);
    const [state, setState] = useState<ActionState<K>>({ status: 'ready' });
    useEffect(
        () => () => {
            active.current?.controller.abort();
            active.current = null;
        },
        [],
    );

    async function runResult<Id extends K>(
        id: Id,
    ): Promise<ActionResult<Awaited<ReturnType<A[Id]['execute']>>>> {
        if (!Object.hasOwn(actions, id)) throw Error('Unknown screen action: ' + id);
        const action = actions[id];
        if (!action) throw Error('Unknown screen action: ' + id);
        const loading = action.loading ?? 'button';
        if (typeof loading === 'object' && !loading.target.trim())
            throw Error('Section loading target required');
        const read = action.mode === 'latest-read';
        if (active.current) {
            if (!read || !active.current.read || active.current.id !== id)
                return { status: 'busy' };
            active.current.controller.abort();
        }
        const controller = new AbortController();
        const execution = { controller, id, read };
        active.current = execution;
        setState({ status: 'executing', action: id, loading });
        try {
            const value = await action.execute(controller.signal);
            if (active.current !== execution || controller.signal.aborted)
                return { status: 'obsolete' };
            setState({ status: 'ready' });
            return { status: 'success', value: value as Awaited<ReturnType<A[Id]['execute']>> };
        } catch (error) {
            if (active.current !== execution || controller.signal.aborted)
                return { status: 'obsolete' };
            if (error instanceof ObsoleteActionResult) {
                setState({ status: 'ready' });
                return { status: 'obsolete' };
            }
            setState({ status: 'error', action: id });
            return { status: 'error' };
        } finally {
            if (active.current === execution) active.current = null;
        }
    }

    async function run(id: K): Promise<boolean> {
        return (await runResult(id)).status === 'success';
    }
    function cancelRead(id: K) {
        if (active.current?.id !== id || !active.current.read) return;
        active.current.controller.abort();
        active.current = null;
        setState({ status: 'ready' });
    }

    function isLoading(mode: 'none' | 'button' | 'screen' | 'section', target?: string) {
        if (state.status !== 'executing') return false;
        return typeof state.loading === 'object'
            ? mode === 'section' && state.loading.target === target
            : state.loading === mode;
    }
    return {
        state,
        run,
        runResult,
        cancelRead,
        busy: state.status === 'executing',
        isLoading,
        isExecuting: () => active.current !== null,
    };
}

/** Visible status and busy region; caller owns disabling conflicting controls. */
export function ActionRegion({
    busy,
    label = 'Processing…',
    children,
}: {
    busy: boolean;
    label?: string;
    children: ReactNode;
}) {
    return (
        <Box>
            {busy && (
                <Box role="status" sx={{ display: 'flex', gap: 1, alignItems: 'center', py: 1 }}>
                    <CircularProgress size={20} aria-hidden="true" />
                    <span>{label}</span>
                </Box>
            )}
            <Box aria-busy={busy}>{children}</Box>
        </Box>
    );
}
