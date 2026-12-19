import { freezeDefinition, type ComponentPresentation } from '#framework/configuration/index.ts';
import {
    screenMetadata,
    type PreparedScreenRule,
    type ScreenId,
    type ScreenOverrideModule,
} from '#app/screens/catalogue/catalogue.server.ts';
import { prefixComponents } from '#app/screens/catalogue/contracts.ts';
import type { SectionVariant } from '#app/sections/contract.ts';
import { productGroups } from '#app/products/registry.ts';
import { tenantGroups } from '#app/tenants/registry.ts';
import {
    createScopeVocabulary,
    parseScopeName,
    scopeNameChain,
    type ScopeSelector,
} from '../scope-names.ts';
import { tenantCatalogue } from './index.ts';
import { screenOverrideLoaders } from '#app/screens/catalogue/overrides.generated.ts';
import { sectionVariantLoaders } from '#app/sections/variants.generated.ts';

/** Finite, immutable vocabulary built once from the authored registries; never from requests. */
export const scopeVocabulary = createScopeVocabulary({
    tenants: tenantCatalogue.tenants,
    products: Object.keys(tenantCatalogue.products),
    tenantGroups,
    productGroups,
});

type Loader<T> = () => Promise<{ default: T }>;
type Loaders<T> = Readonly<Record<string, Loader<T>>>;
const overrideIndex: Readonly<Record<string, Loaders<ScreenOverrideModule>>> =
    screenOverrideLoaders;
const sectionIndex: Readonly<Record<string, Loaders<SectionVariant>>> = sectionVariantLoaders;

function sectionsOf(id: ScreenId): readonly string[] {
    const metadata = screenMetadata[id];
    if (!('sectionFields' in metadata) || !metadata.sectionFields) return [];
    return metadata.sections
        .filter((section) => section.startsWith('section.'))
        .map((section) => section.slice('section.'.length))
        .filter((section) => Object.hasOwn(sectionIndex, section));
}

async function readOverride(id: ScreenId, scope: string) {
    const loader = overrideIndex[id]?.[scope];
    if (!loader) return undefined;
    const authored = (await loader()).default;
    if (authored.screenId !== id)
        throw Error('Invalid screen override ownership: ' + id + '/' + scope);
    return authored;
}
async function readSectionVariant(section: string, scope: string) {
    const loader = sectionIndex[section]?.[scope];
    if (!loader) return undefined;
    const authored = (await loader()).default;
    if (authored.sectionId !== section)
        throw Error('Invalid section variant ownership: ' + section + '/' + scope);
    return authored;
}

/** Section variants first, then the screen's own override: the screen is more specific. */
function prepare(
    id: ScreenId,
    scope: string,
    selector: ScopeSelector,
    variants: readonly SectionVariant[],
    override: ScreenOverrideModule | undefined,
): PreparedScreenRule {
    const prefix = screenMetadata[id].sectionFields;
    const sectionComponents: Record<string, ComponentPresentation> = {};
    for (const variant of variants)
        for (const [field, patch] of Object.entries(variant.fields)) {
            const key = prefix + '.' + field;
            if (Object.hasOwn(sectionComponents, key))
                throw Error('Duplicate section variant field: ' + id + '/' + scope + '/' + key);
            sectionComponents[key] = patch;
        }
    const apply = override?.apply ?? {};
    const components = variants.length
        ? { ...sectionComponents, ...apply.components }
        : apply.components;
    const merged = components === apply.components ? apply : { ...apply, components };
    const tenantId = selector.tenantId ?? selector.tenantGroup;
    const productId = selector.productId ?? selector.productGroup;
    const prefixed =
        components === apply.components && override
            ? override.components
            : prefixComponents(id, components);
    return freezeDefinition({
        when: selector,
        apply: merged,
        ...(tenantId === undefined ? {} : { tenantId }),
        ...(productId === undefined ? {} : { productId }),
        ...(prefixed ? { components: prefixed } : {}),
    });
}

async function loadScope(id: ScreenId, scope: string): Promise<PreparedScreenRule | undefined> {
    const [override, ...variants] = await Promise.all([
        readOverride(id, scope),
        ...sectionsOf(id).map((section) => readSectionVariant(section, scope)),
    ]);
    const present = variants.filter((variant): variant is SectionVariant => !!variant);
    if (!override && !present.length) return undefined;
    return prepare(id, scope, parseScopeName(scope, scopeVocabulary), present, override);
}

/** Select the applicable override and section-variant files, least specific first. */
export async function loadScreenRules(
    id: ScreenId,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): Promise<readonly PreparedScreenRule[]> {
    if (!Object.hasOwn(screenMetadata, id)) throw Error('Unknown screen: ' + id);
    const names = scopeNameChain(scope, ancestry, scopeVocabulary);
    const rules = await Promise.all(names.map((name) => loadScope(id, name)));
    return rules.filter((rule): rule is PreparedScreenRule => !!rule);
}

/** Verification only: every authored scope for one screen, including ineligible scopes. */
export async function loadAllScreenRules(id: ScreenId): Promise<readonly PreparedScreenRule[]> {
    if (!Object.hasOwn(screenMetadata, id)) throw Error('Unknown screen: ' + id);
    const names = new Set([
        ...Object.keys(overrideIndex[id] ?? {}),
        ...sectionsOf(id).flatMap((section) => Object.keys(sectionIndex[section] ?? {})),
    ]);
    const rules = await Promise.all([...names].sort().map((name) => loadScope(id, name)));
    return rules.filter((rule): rule is PreparedScreenRule => !!rule);
}
