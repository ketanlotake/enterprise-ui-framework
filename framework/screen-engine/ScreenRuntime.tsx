'use client';
import { Component, useEffect, useId, useState, type ComponentType, type ReactNode } from 'react';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import { ConditionalPresentation } from '#framework/design-system/index.tsx';
import type { ConditionalPresentationSpec } from '#framework/configuration/index.ts';
import type { WorkspaceContext } from '#framework/contracts/index.ts';

export interface ScreenExecutionContext<C extends WorkspaceContext = WorkspaceContext> {
    readonly screenId: string;
    readonly instanceId: string;
    readonly workspace: C;
}
export interface ScreenStartContext<
    Input,
    C extends WorkspaceContext = WorkspaceContext,
> extends ScreenExecutionContext<C> {
    readonly input: Input;
    readonly signal: AbortSignal;
}
export interface ScreenProps<Input, C extends WorkspaceContext = WorkspaceContext, Data = void> {
    readonly context: ScreenExecutionContext<C>;
    readonly input: Input;
    readonly startData: Data;
}
export type ScreenPresentationFacts<Input, C extends WorkspaceContext, Data> = Readonly<{
    workspace: C;
    input: Input;
    startData: Data;
}>;
export type ScreenPresentation<
    Input,
    C extends WorkspaceContext,
    Data,
> = ConditionalPresentationSpec<ScreenPresentationFacts<Input, C, Data>> &
    Readonly<{ ancestry?: (workspace: C) => readonly string[] }>;
export interface ScreenDefinition<
    Input,
    C extends WorkspaceContext = WorkspaceContext,
    Data = void,
> {
    readonly id: string;
    readonly Component: ComponentType<ScreenProps<Input, C, Data>>;
    readonly START: (context: ScreenStartContext<Input, C>) => Data | Promise<Data>;
    readonly presentation?: ScreenPresentation<Input, C, Data>;
    /** START is initialization only; never perform persisted writes here. */
    readonly startTimeoutMs?: number;
}
/** Explicit, synchronous no-op lifecycle for screens with prepared input. */
export function noInitialization(): void {
    return undefined;
}
export function defineScreen<Input, C extends WorkspaceContext = WorkspaceContext, Data = void>(
    definition: ScreenDefinition<Input, C, Data>,
): ScreenDefinition<Input, C, Data> {
    if (!definition.id.trim()) throw new Error('Screen ID required');
    if (typeof definition.START !== 'function')
        throw new Error('Screen START required: ' + definition.id);
    if (
        definition.startTimeoutMs !== undefined &&
        (!Number.isFinite(definition.startTimeoutMs) || definition.startTimeoutMs <= 0)
    )
        throw Error('START timeout must be positive');
    return Object.freeze({ ...definition });
}
type StartState<Data> =
    { status: 'loading' } | { status: 'ready'; data: Data } | { status: 'error' };
type RuntimeProps<Input, C extends WorkspaceContext, Data> = {
    definition: ScreenDefinition<Input, C, Data>;
    workspace: C;
    input: Input;
    /** Explicit business-entry identity, independent of changing form input. */
    entryKey?: string | number;
};
export function ScreenRuntime<Input, C extends WorkspaceContext, Data>(
    props: RuntimeProps<Input, C, Data>,
) {
    const { definition, workspace } = props;
    // An entry is scoped to identity, not to changing form props or object identity.
    const key = JSON.stringify([
        definition.id,
        props.entryKey,
        workspace.tenantId,
        workspace.productId,
        workspace.userId,
        workspace.locale,
        workspace.permissions,
    ]);
    return (
        <ScreenErrorBoundary key={key}>
            <ScreenEntry {...props} />
        </ScreenErrorBoundary>
    );
}
function ScreenEntry<Input, C extends WorkspaceContext, Data>({
    definition,
    workspace,
    input,
}: RuntimeProps<Input, C, Data>) {
    const instanceId = useId();
    const [entry] = useState(() => ({
        definition,
        input,
        context: Object.freeze({ screenId: definition.id, instanceId, workspace }),
    }));
    const immediate = Object.is(entry.definition.START, noInitialization);
    // The explicit no-op declares void data and never needs a client loading round trip.
    const [state, setState] = useState<StartState<Data>>(() =>
        immediate ? { status: 'ready', data: noInitialization() as Data } : { status: 'loading' },
    );
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        if (immediate) return;
        const controller = new AbortController();
        const signal = controller.signal;
        const timer = setTimeout(() => {
            controller.abort();
            setState({ status: 'error' });
        }, entry.definition.startTimeoutMs ?? 30_000);
        // Defer work until committed; a Strict Mode cleanup can cancel before invocation.
        void Promise.resolve().then(async () => {
            if (signal.aborted) return;
            try {
                const data = await entry.definition.START({
                    ...entry.context,
                    input: entry.input,
                    signal,
                });
                if (!signal.aborted) setState({ status: 'ready', data });
            } catch {
                if (!signal.aborted) setState({ status: 'error' });
            } finally {
                clearTimeout(timer);
            }
        });
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [entry, immediate, attempt]);
    return (
        <div data-screen-id={entry.definition.id} data-screen-status={state.status}>
            {state.status === 'loading' ? (
                <Box role="status" aria-label="Loading screen" sx={{ p: 4, textAlign: 'center' }}>
                    <CircularProgress aria-hidden="true" />
                    <Box>Preparing screen…</Box>
                </Box>
            ) : state.status === 'error' ? (
                <Stack spacing={2} sx={{ p: 2 }}>
                    <Alert severity="error">Unable to initialize screen. Please try again.</Alert>
                    <Box>
                        <Button
                            variant="outlined"
                            onClick={() => {
                                setState({ status: 'loading' });
                                setAttempt((n) => n + 1);
                            }}
                        >
                            Retry
                        </Button>
                    </Box>
                </Stack>
            ) : (
                <ScreenContent
                    definition={entry.definition}
                    context={entry.context}
                    input={input}
                    startData={state.data}
                />
            )}
        </div>
    );
}

/** Contain rendering failures without automatically remounting forms or replaying actions. */
class ScreenErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    render() {
        if (this.state.failed)
            return (
                <Alert severity="error">
                    Unable to display this screen. Leave and reopen the screen to continue.
                </Alert>
            );
        return this.props.children;
    }
}

/** Apply entry presentation after START, for the current mounted entry. */
export function ScreenContent<Input, C extends WorkspaceContext, Data>({
    definition,
    ...props
}: ScreenProps<Input, C, Data> & { definition: ScreenDefinition<Input, C, Data> }) {
    const Component = definition.Component;
    const spec = definition.presentation;
    if (!spec) return <Component {...props} />;
    const workspace = props.context.workspace;
    return (
        <ConditionalPresentation
            screenId={definition.id}
            scope={workspace}
            ancestry={spec.ancestry?.(workspace) ?? [workspace.tenantId]}
            facts={{ workspace, input: props.input, startData: props.startData }}
            spec={spec}
        >
            <Component {...props} />
        </ConditionalPresentation>
    );
}
