import {
    applicationProcess,
    applyProcessVariants,
    type ApplicationProcess,
    type ProcessVariant,
} from '#app/processes/application/definition/process.ts';
import { scopeNameChain } from '../scope-names.ts';
import { processVariantLoaders } from '#app/processes/application/definition/variants.generated.ts';
import { scopeVocabulary } from './scope-rules.ts';
import { APPLICATION_SCREEN_IDS } from '#app/screens/catalogue/identities.ts';

type Loaders = Readonly<Record<string, () => Promise<{ default: ProcessVariant }>>>;

/**
 * Every business process: its base definition, the screens it may use and its scope variants.
 * A new process adds one entry here and one folder under app/processes/ (ADR-047).
 */
const processes = Object.freeze({
    application: Object.freeze({
        definition: applicationProcess,
        screens: APPLICATION_SCREEN_IDS,
        variants: processVariantLoaders.application as Loaders,
    }),
});
export type ProcessId = keyof typeof processes;
export const PROCESS_IDS = Object.freeze(Object.keys(processes) as ProcessId[]);
export function isProcessId(value: string): value is ProcessId {
    return Object.hasOwn(processes, value);
}
/** Whether a screen can be one of this process's steps (in its base or any scope variant). */
export function isProcessScreen(processId: ProcessId, screenId: string) {
    return (processes[processId].screens as readonly string[]).includes(screenId);
}

/** The first screen of a process's base definition: where a new instance starts. */
export function startScreen(processId: ProcessId) {
    return processes[processId].definition.steps[0]!.screen;
}

/** Resolve one process for one scope; nothing is retained across calls. */
export async function resolveProcess(
    scope: Readonly<{ tenantId: string; productId: string }>,
    ancestry: readonly string[],
    processId: ProcessId,
): Promise<ApplicationProcess> {
    const { definition, variants } = processes[processId];
    const names = scopeNameChain(scope, ancestry, scopeVocabulary).filter((name) =>
        Object.hasOwn(variants, name),
    );
    if (!names.length) return definition;
    const modules = await Promise.all(names.map(async (name) => (await variants[name]!()).default));
    for (const variant of modules)
        if (variant.processId !== definition.id) throw Error('Invalid process variant ownership');
    return applyProcessVariants(definition, modules);
}
