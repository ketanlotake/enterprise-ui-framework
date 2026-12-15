import {
    resolveComponentConfiguration,
    resolveTemplateConfiguration,
    mergeDeclarativePresentation,
    selectScopedLayers,
} from '#framework/configuration';
import { tenantPath, supportsScope, type TenantId, type ProductId } from '../scope.ts';
import { templateDefinitions, type TemplateScreenId } from './contracts.ts';
import { loadConfigurationForScreen } from './layers.ts';
import { resolveScreenComposition } from './composition.ts';
export { templateDefinitions, type TemplateScreenId };

/** Resolve one validated tenant/product scope; results are local to each call. */
export function createScreenResolver({
    tenantId,
    productId,
}: {
    tenantId: TenantId;
    productId: ProductId;
}) {
    const scope = { tenantId, productId };
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const ancestry = tenantPath(tenantId);

    async function resolve(screenId: TemplateScreenId) {
        if (!Object.hasOwn(templateDefinitions, screenId))
            throw Error('Unknown screen: ' + screenId);
        const def = templateDefinitions[screenId];
        const index = await loadConfigurationForScreen(screenId, scope, ancestry);
        return {
            components: resolveComponentConfiguration(index.components, scope, ancestry),
            presentation: mergeDeclarativePresentation(
                selectScopedLayers(index.presentation, scope, ancestry).map((layer) => layer.spec),
            ),
            template: resolveTemplateConfiguration(
                index.templates,
                scope,
                ancestry,
                screenId,
                def.ids[0],
                def.ids,
                def.sections,
            ),
            composition: resolveScreenComposition(scope, ancestry, screenId, index),
        };
    }

    async function presentation(screenId: TemplateScreenId) {
        return (await resolve(screenId)).components;
    }

    async function template(screenId: TemplateScreenId) {
        return (await resolve(screenId)).template;
    }

    return { ancestry, presentation, template, resolve };
}

export function resolvePresentation(
    tenantId: TenantId,
    productId: ProductId,
    screenId: TemplateScreenId,
) {
    return createScreenResolver({ tenantId, productId }).presentation(screenId);
}

export function resolveScreenTemplate(
    tenantId: TenantId,
    productId: ProductId,
    screenId: TemplateScreenId,
) {
    return createScreenResolver({ tenantId, productId }).template(screenId);
}
