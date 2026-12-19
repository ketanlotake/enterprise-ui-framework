import { applyProcessVariants } from '#framework/configuration/index.ts';
import { applicationRegistration } from '#app/processes/application/definition/registration.ts';
import { scopeNameChain } from '../scope-names.ts';
import { scopeVocabulary } from './scope-rules.ts';
import type { Permission } from '../scope.ts';

/**
 * The process registry: one line per business process. Each process registers itself in
 * `app/processes/<process>/definition/registration.ts`; the shared manager, service and transport
 * read only that contract and never import a process's own types (ADR-047, ADR-048).
 */
const processes = Object.freeze({
    application: applicationRegistration,
} satisfies Record<string, { permission: Permission }>);
type Registry = typeof processes;
export type ProcessId = keyof Registry;
/** The registration of one process. */
export type ProcessRegistrationOf<P extends ProcessId> = Registry[P];
/** The base definition type of one process: its id, stages and screens. */
export type ProcessDefinitionOf<P extends ProcessId> = Registry[P]['definition'];
/** The stages of one process. */
export type ProcessStageOf<P extends ProcessId> = ProcessDefinitionOf<P>['steps'][number]['stage'];
/** Every screen one process may render. */
export type ProcessScreenOf<P extends ProcessId> = Registry[P]['screens'][number];
/** Every screen of every process. */
export type AnyProcessScreen = ProcessScreenOf<ProcessId>;

export const PROCESS_IDS = Object.freeze(Object.keys(processes) as ProcessId[]);
export function isProcessId(value: string): value is ProcessId {
    return Object.hasOwn(processes, value);
}
export function processRegistration<P extends ProcessId>(processId: P): Registry[P] {
    return processes[processId];
}
/** Whether a screen can be one of this process's steps (in its base or any scope variant). */
export function isProcessScreen<P extends ProcessId>(
    processId: P,
    screenId: string,
): screenId is ProcessScreenOf<P> {
    return (processes[processId].screens as readonly string[]).includes(screenId);
}

/** The first screen of a process's base definition: where a new instance starts. */
export function startScreen<P extends ProcessId>(processId: P): ProcessScreenOf<P> {
    return processes[processId].definition.steps[0]!.screen;
}

/** Resolve one process for one scope; nothing is retained across calls. */
export async function resolveProcess<P extends ProcessId>(
    scope: Readonly<{ tenantId: string; productId: string }>,
    ancestry: readonly string[],
    processId: P,
): Promise<ProcessDefinitionOf<P>> {
    const { definition, variants, screens } = processes[processId];
    const names = scopeNameChain(scope, ancestry, scopeVocabulary).filter((name) =>
        Object.hasOwn(variants, name),
    );
    if (!names.length) return definition;
    const modules = await Promise.all(names.map(async (name) => (await variants[name]!()).default));
    for (const variant of modules)
        if (variant.processId !== definition.id) throw Error('Invalid process variant ownership');
    return applyProcessVariants(definition, modules, screens);
}
