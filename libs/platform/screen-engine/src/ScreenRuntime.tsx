"use client";
import { useId, useMemo, type ComponentType } from 'react';
import type { AppContext } from '@company/platform-context';
export interface ScreenExecutionContext {
    readonly screenId: string;
    readonly instanceId: string;
    readonly workspace: AppContext;
}
export interface ScreenProps<Input> {
    readonly context: ScreenExecutionContext;
    readonly input: Input;
}
export interface ScreenDefinition<Input> {
    readonly id: string;
    readonly Component: ComponentType<ScreenProps<Input>>;
}
export function defineScreen<Input>(definition: ScreenDefinition<Input>): ScreenDefinition<Input> {
    if (!definition.id.trim()) throw new Error('Screen ID required');
    return Object.freeze({ ...definition });
}
export function ScreenRuntime<Input>({ definition, workspace, input }: {
    definition: ScreenDefinition<Input>; workspace: AppContext; input: Input;
}) {
    const instanceId = useId();
    const context = useMemo<ScreenExecutionContext>(() => Object.freeze({
        screenId: definition.id, instanceId, workspace
    }), [definition.id, instanceId, workspace]);
    const Component = definition.Component;
    return <Component context={context} input={input}/>;
}
