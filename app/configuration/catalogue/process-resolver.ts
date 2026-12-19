import {
    applicationProcess,
    applyProcessVariants,
    type ApplicationProcess,
    type ProcessVariant,
} from '#app/processes/application/definition/process.ts';
import { scopeNameChain } from '../scope-names.ts';
import { processVariantLoaders } from '#app/processes/application/definition/variants.generated.ts';
import { scopeVocabulary } from './scope-rules.ts';

type Loaders = Readonly<Record<string, () => Promise<{ default: ProcessVariant }>>>;
const variants: Loaders = processVariantLoaders.application;

/** Resolve the application process for one scope; nothing is retained across calls. */
export async function resolveApplicationProcess(
    scope: Readonly<{ tenantId: string; productId: string }>,
    ancestry: readonly string[],
): Promise<ApplicationProcess> {
    const names = scopeNameChain(scope, ancestry, scopeVocabulary).filter((name) =>
        Object.hasOwn(variants, name),
    );
    if (!names.length) return applicationProcess;
    const modules = await Promise.all(names.map(async (name) => (await variants[name]!()).default));
    for (const variant of modules)
        if (variant.processId !== applicationProcess.id)
            throw Error('Invalid process variant ownership');
    return applyProcessVariants(applicationProcess, modules);
}
