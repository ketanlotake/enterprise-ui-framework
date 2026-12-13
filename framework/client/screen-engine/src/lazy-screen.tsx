'use client';
// Input: Screen ID, lazy definition loader and optional idle timeout.
// Flow: Cache the definition load; bridge START and React.lazy; schedule optional preload.
// Output: Lazy screen definition, preload function and idle cleanup.

import { lazy, type ComponentType } from 'react';
import {
    defineScreen,
    ScreenContent,
    type ScreenDefinition,
    type ScreenProps,
} from './ScreenRuntime';
import type { WorkspaceContext } from '@framework/contracts';
/** Cache only immutable module definitions, never START data or execution context. */
export function lazyScreen<Input, C extends WorkspaceContext, Data = void>(
    id: string,
    load: () => Promise<ScreenDefinition<Input, C, Data>>,
) {
    let pending: Promise<ScreenDefinition<Input, C, Data>> | undefined;
    function preload() {
        if (!pending)
            pending = load()
                .then((definition) => {
                    if (definition.id !== id) throw Error('Lazy screen ID mismatch: ' + id);
                    return definition;
                })
                .catch((error) => {
                    pending = undefined;
                    throw error;
                });
        return pending;
    }
    const Component = lazy(
        async (): Promise<{ default: ComponentType<ScreenProps<Input, C, Data>> }> => {
            const definition = await preload();
            // Wrap the real definition so its local presentation is not discarded by lazy loading.
            function Loaded(props: ScreenProps<Input, C, Data>) {
                return <ScreenContent definition={definition} {...props} />;
            }
            return { default: Loaded };
        },
    );
    return Object.freeze({
        definition: defineScreen<Input, C, Data>({
            id,
            Component,
            START: async (context) => {
                const definition = await preload();
                if (context.signal.aborted) throw Error('Screen entry cancelled');
                return definition.START(context);
            },
        }),
        preload,
    });
}
/** Start one likely next module after rendering; cancel on unmount. */
export function preloadWhenIdle(preload: () => Promise<unknown>, timeout = 1500) {
    if (typeof window === 'undefined') return () => undefined;
    const load = () => {
        void preload().catch(() => {
            /* Actual navigation handles the chunk failure. */
        });
    };
    if (typeof window.requestIdleCallback === 'function') {
        const id = window.requestIdleCallback(load, { timeout });
        return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(load, timeout);
    return () => window.clearTimeout(id);
}
