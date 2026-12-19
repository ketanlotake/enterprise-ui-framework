import 'server-only';
import type { ReactElement } from 'react';
import {
    applicationTransitionSchema,
    type ProcessCheckpoint,
    type ProcessTransition,
} from '#app/data-access/index.ts';
import { transitionApplicationServer } from '#app/data-access/server.ts';
import type { AppContext, ProcessId } from '#app/configuration/index.ts';
import type { ActiveScreenConfiguration } from '#app/configuration/snapshot.ts';
import { composeApplicationScreen } from '#app/processes/application/client/entries.server.tsx';
import type { RequestContext } from '#framework/request-pipeline/index.ts';

/**
 * What the shared process runtime calls for one process: parse its step request, commit it, and
 * compose its server view (ADR-048). Methods keep each process's own parameter types; the runtime
 * only passes a process the values its own schema parsed and its own screens resolved.
 */
export type ProcessBinding = Readonly<{
    transition: Readonly<{
        safeParse(input: unknown): { success: true; data: ProcessTransition } | { success: false };
    }>;
    commit(
        context: RequestContext<AppContext>,
        transition: ProcessTransition,
    ): Promise<ProcessCheckpoint>;
    compose(screen: ActiveScreenConfiguration): ReactElement;
}>;

/** One line per business process; its definition registers in app/processes/<process>/. */
const processBindings = Object.freeze({
    application: Object.freeze({
        transition: applicationTransitionSchema,
        commit: transitionApplicationServer,
        compose: composeApplicationScreen,
    }),
} satisfies Record<ProcessId, ProcessBinding>);
type Bindings = typeof processBindings;

/** The committed result one process's transport returns. */
export type ProcessCommitOf<P extends ProcessId> = Awaited<ReturnType<Bindings[P]['commit']>>;

export function processBinding(processId: ProcessId): ProcessBinding {
    return processBindings[processId];
}
