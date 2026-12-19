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
    /** Optional bounded wait for explicitly read-only actions. */
    timeoutMs?: number;
}>;
/** Data-only action binding. Execution mode and timeouts stay owned by the handler. */
export type ScreenActionBinding<Handler extends string = string> = Readonly<{
    handler: Handler;
    loading?: ActionLoading;
}>;

export function bindScreenActions<K extends string, H extends string>(
    definitions: Readonly<Record<K, ScreenActionBinding<H>>>,
    handlers: Readonly<Record<H, ScreenAction>>,
): Readonly<Record<K, ScreenAction>> {
    const actions = Object.create(null) as Record<K, ScreenAction>;
    for (const id of Object.keys(definitions) as K[]) {
        const definition = definitions[id];
        if (!Object.hasOwn(handlers, definition.handler))
            throw Error('Unregistered screen action handler: ' + definition.handler);
        const handler = handlers[definition.handler];
        actions[id] = {
            ...handler,
            loading: definition.loading ?? handler.loading,
        };
    }
    return Object.freeze(actions);
}

export type ActionResult<T> =
    { status: 'success'; value: T } | { status: 'busy' | 'obsolete' | 'error' };

class ObsoleteActionResult extends Error {}

/** Release a UI wait even if an adapter ignores cancellation; consume late rejection. */
export function awaitAbortable<T>(work: T | PromiseLike<T>, signal: AbortSignal): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const abort = () => {
            signal.removeEventListener('abort', abort);
            reject(signal.reason);
        };
        signal.addEventListener('abort', abort, { once: true });
        Promise.resolve(work).then(
            (value) => {
                signal.removeEventListener('abort', abort);
                if (!signal.aborted) resolve(value);
            },
            (error: unknown) => {
                signal.removeEventListener('abort', abort);
                reject(error);
            },
        );
        if (signal.aborted) abort();
    });
}

/** Run a validated read or operation and apply its result only while relevant. */
export function resultAction<T>(options: {
    execute: (signal: AbortSignal) => Promise<T>;
    apply: (value: T) => void;
    isCurrent?: () => boolean;
    loading?: ActionLoading;
    mode?: 'latest-read';
    timeoutMs?: number;
}) {
    return {
        loading: options.loading,
        mode: options.mode,
        timeoutMs: options.timeoutMs,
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

type ApiActionOptions<Input, Response> = Omit<
    Parameters<typeof resultAction<Response>>[0],
    'execute' | 'apply'
> & {
    api: (input: Input, signal: AbortSignal) => Promise<Response>;
    input: () => Input;
};

/** Screen-owned request capture, optional result projection and explicit UI binding. */
export function apiAction<Input, Response>(
    options: ApiActionOptions<Input, Response> & {
        mapResponse?: never;
        apply: (value: Response) => void;
    },
): ReturnType<typeof resultAction<Response>>;
export function apiAction<Input, Response, Output>(
    options: ApiActionOptions<Input, Response> & {
        mapResponse: (response: Response, input: Input) => Output;
        apply: (value: Output) => void;
    },
): ReturnType<typeof resultAction<Output>>;
export function apiAction<Input, Response, Output>(
    options: ApiActionOptions<Input, Response> &
        (
            | { mapResponse?: never; apply: (value: Response) => void }
            | {
                  mapResponse: (response: Response, input: Input) => Output;
                  apply: (value: Output) => void;
              }
        ),
) {
    if (options.mapResponse) {
        const { mapResponse, apply } = options;
        return resultAction({
            ...options,
            apply,
            execute: async (signal) => {
                const input = options.input();
                const response = await options.api(input, signal);
                signal.throwIfAborted();
                if (options.isCurrent?.() === false) throw new ObsoleteActionResult();
                return mapResponse(response, input);
            },
        });
    }
    return resultAction({
        ...options,
        execute: (signal) => options.api(options.input(), signal),
    });
}

type ActionState<K extends string> =
    | { status: 'ready' }
    | { status: 'executing'; action: K; loading: ActionLoading }
    | { status: 'error'; action: K };

/** One in-flight action per mounted controller; no module-global user state. */
export function useScreenActions<A extends Readonly<Record<string, ScreenAction>>>(actions: A) {
    type K = Extract<keyof A, string>;
    const activeAction = useRef<{
        controller: AbortController;
        id: K;
        isLatestRead: boolean;
    } | null>(null);
    const [state, setState] = useState<ActionState<K>>({ status: 'ready' });
    useEffect(
        () => () => {
            activeAction.current?.controller.abort();
            activeAction.current = null;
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
        const isLatestRead = action.mode === 'latest-read';
        const timeoutMs = action.timeoutMs ?? 30_000;
        if (
            action.timeoutMs !== undefined &&
            (!isLatestRead || !Number.isFinite(timeoutMs) || timeoutMs <= 0)
        )
            throw Error('Only reads support a positive timeout');
        if (activeAction.current) {
            if (
                !isLatestRead ||
                !activeAction.current.isLatestRead ||
                activeAction.current.id !== id
            )
                return { status: 'busy' };
            activeAction.current.controller.abort();
        }
        const controller = new AbortController();
        const execution = { controller, id, isLatestRead };
        activeAction.current = execution;
        setState({ status: 'executing', action: id, loading });
        let timedOut = false;
        const timer = isLatestRead
            ? setTimeout(() => {
                  timedOut = true;
                  controller.abort();
              }, timeoutMs)
            : undefined;
        try {
            const work = action.execute(controller.signal);
            const value = isLatestRead ? await awaitAbortable(work, controller.signal) : await work;
            if (activeAction.current !== execution || controller.signal.aborted)
                return { status: 'obsolete' };
            setState({ status: 'ready' });
            return { status: 'success', value: value as Awaited<ReturnType<A[Id]['execute']>> };
        } catch (error) {
            if (activeAction.current !== execution) return { status: 'obsolete' };
            if (timedOut) {
                setState({ status: 'error', action: id });
                return { status: 'error' };
            }
            if (controller.signal.aborted) return { status: 'obsolete' };
            if (error instanceof ObsoleteActionResult) {
                setState({ status: 'ready' });
                return { status: 'obsolete' };
            }
            setState({ status: 'error', action: id });
            return { status: 'error' };
        } finally {
            clearTimeout(timer);
            if (activeAction.current === execution) activeAction.current = null;
        }
    }

    async function run(id: K): Promise<boolean> {
        return (await runResult(id)).status === 'success';
    }
    function cancelRead(id: K) {
        if (activeAction.current?.id !== id || !activeAction.current.isLatestRead) return;
        activeAction.current.controller.abort();
        activeAction.current = null;
        setState({ status: 'ready' });
    }

    function clearError(id: K) {
        setState((current) =>
            current.status === 'error' && current.action === id ? { status: 'ready' } : current,
        );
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
        clearError,
        busy: state.status === 'executing',
        isLoading,
        isExecuting: () => activeAction.current !== null,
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
