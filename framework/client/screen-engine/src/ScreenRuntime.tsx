"use client";
import { useId, useMemo, type ComponentType } from 'react';
import type { WorkspaceContext } from '@framework/contracts';
export interface ScreenExecutionContext<C extends WorkspaceContext = WorkspaceContext> {
    readonly screenId: string;
    readonly instanceId: string;
    readonly workspace: C;
}
export interface ScreenProps<Input, C extends WorkspaceContext = WorkspaceContext> {
    readonly context: ScreenExecutionContext<C>;
    readonly input: Input;
}
export interface ScreenDefinition<Input, C extends WorkspaceContext = WorkspaceContext> {
    readonly id: string;
    readonly Component: ComponentType<ScreenProps<Input,C>>;
}
export function defineScreen<Input,C extends WorkspaceContext = WorkspaceContext>(definition: ScreenDefinition<Input,C>): ScreenDefinition<Input,C> {
    if (!definition.id.trim()) throw new Error('Screen ID required');
    return Object.freeze({ ...definition });
}
export function ScreenRuntime<Input,C extends WorkspaceContext>({ definition, workspace, input }: {
    definition: ScreenDefinition<Input,C>; workspace: C; input: Input;
}) {
    const instanceId = useId();
    const context = useMemo<ScreenExecutionContext<C>>(() => Object.freeze({
        screenId: definition.id, instanceId, workspace
    }), [definition.id, instanceId, workspace]);
    const Component = definition.Component;
    return <div data-screen-id={definition.id}><Component context={context} input={input}/></div>;
}
