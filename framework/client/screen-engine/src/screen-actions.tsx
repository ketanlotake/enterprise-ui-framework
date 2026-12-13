'use client';
// Input: Named screen actions with execution callbacks and loading metadata.
// Flow: Coordinate active action, cancellation and loading state; expose action region status.
// Output: Action execution controls and loading-aware React region.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Box, CircularProgress } from '@mui/material';

export type ActionLoading =
    'none' | 'button' | 'screen' | Readonly<{ type: 'section'; target: string }>;
export type ScreenAction = Readonly<{
    execute: (signal: AbortSignal) => void | Promise<void>;
    loading?: ActionLoading;
}>;
type ActionState<K extends string> =
    | { status: 'ready' }
    | { status: 'executing'; action: K; loading: ActionLoading }
    | { status: 'error'; action: K };

/** One in-flight action per mounted controller; no module-global user state. */
export function useScreenActions<K extends string>(actions: Readonly<Record<K, ScreenAction>>) {
    const active = useRef<AbortController | null>(null);
    const [state, setState] = useState<ActionState<K>>({ status: 'ready' });
    useEffect(
        () => () => {
            active.current?.abort();
            active.current = null;
        },
        [],
    );

    async function run(id: K): Promise<boolean> {
        if (active.current) return false;
        if (!Object.hasOwn(actions, id)) throw Error('Unknown screen action: ' + id);
        const action = actions[id];
        const loading = action.loading ?? 'button';
        if (typeof loading === 'object' && !loading.target.trim())
            throw Error('Section loading target required');
        const controller = new AbortController();
        active.current = controller;
        setState({ status: 'executing', action: id, loading });
        try {
            await action.execute(controller.signal);
            if (active.current !== controller || controller.signal.aborted) return false;
            setState({ status: 'ready' });
            return true;
        } catch {
            if (active.current === controller && !controller.signal.aborted)
                setState({ status: 'error', action: id });
            return false;
        } finally {
            if (active.current === controller) active.current = null;
        }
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
