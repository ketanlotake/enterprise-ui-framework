import {
    applicationJourney,
    applyJourneyVariants,
    type ApplicationJourney,
    type JourneyVariant,
} from '#app/journeys/application/definition/journey.ts';
import { scopeNameChain } from '../scope-names.ts';
import { journeyVariantLoaders } from '#app/journeys/application/definition/variants.generated.ts';
import { scopeVocabulary } from './scope-rules.ts';

type Loaders = Readonly<Record<string, () => Promise<{ default: JourneyVariant }>>>;
const variants: Loaders = journeyVariantLoaders.application;

/** Resolve the application journey for one scope; nothing is retained across calls. */
export async function resolveApplicationJourney(
    scope: Readonly<{ tenantId: string; productId: string }>,
    ancestry: readonly string[],
): Promise<ApplicationJourney> {
    const names = scopeNameChain(scope, ancestry, scopeVocabulary).filter((name) =>
        Object.hasOwn(variants, name),
    );
    if (!names.length) return applicationJourney;
    const modules = await Promise.all(names.map(async (name) => (await variants[name]!()).default));
    for (const variant of modules)
        if (variant.journeyId !== applicationJourney.id)
            throw Error('Invalid journey variant ownership');
    return applyJourneyVariants(applicationJourney, modules);
}
