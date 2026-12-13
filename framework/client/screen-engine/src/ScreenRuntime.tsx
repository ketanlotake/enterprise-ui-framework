'use client';
// Input: Screen definition, workspace context and typed screen input.
// Flow: Key the entry by scope; capture entry input; run START with cancellation; render state.
// Output: Loading/error/retry UI or screen content with START data and optional presentation.

import { useEffect, useId, useState, type ComponentType } from 'react';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import { ConditionalPresentation } from '@framework/design-system';
import type { ConditionalPresentationSpec } from '@framework/configuration';
import type { WorkspaceContext } from '@framework/contracts';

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
    return Object.freeze({ ...definition });
}
type StartState<Data> =
    { status: 'loading' } | { status: 'ready'; data: Data } | { status: 'error' };
type RuntimeProps<Input, C extends WorkspaceContext, Data> = {
    definition: ScreenDefinition<Input, C, Data>;
    workspace: C;
    input: Input;
};
export function ScreenRuntime<Input, C extends WorkspaceContext, Data>(
    props: RuntimeProps<Input, C, Data>,
) {
    const { definition, workspace } = props;
    // An entry is scoped to identity, not to changing form props or object identity.
    const key = JSON.stringify([
        definition.id,
        workspace.tenantId,
        workspace.productId,
        workspace.userId,
        workspace.locale,
        workspace.permissions,
    ]);
    return <ScreenEntry key={key} {...props} />;
}
function ScreenEntry<Input, C extends WorkspaceContext, Data>({
    definition,
    workspace,
    input,
}: RuntimeProps<Input, C, Data>) {
    // 1. Capture the entry identity and initial START input once per mount.
    const instanceId = useId();
    const [entry] = useState(() => ({
        definition,
        input,
        context: Object.freeze({ screenId: definition.id, instanceId, workspace }),
    }));
    const immediate = Object.is(entry.definition.START, noInitialization);
    // The explicit no-op declares void data and never needs a client loading round trip.
    // 2. Prepared input can render immediately; other entries start loading.
    const [state, setState] = useState<StartState<Data>>(() =>
        immediate ? { status: 'ready', data: noInitialization() as Data } : { status: 'loading' },
    );
    const [attempt, setAttempt] = useState(0);
    // 3. Run START after commit and ignore results after cancellation.
    useEffect(() => {
        if (immediate) return;
        const controller = new AbortController();
        const signal = controller.signal;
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
            }
        });
        return () => controller.abort();
    }, [entry, immediate, attempt]);
    // 4. Render the entry state; ready content receives the current input.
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

/** Apply entry presentation after START, including for lazily loaded definitions. */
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
