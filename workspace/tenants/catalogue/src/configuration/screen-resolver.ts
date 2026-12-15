import {
    resolveComponentConfiguration,
    resolveTemplateConfiguration,
    mergeDeclarativePresentation,
    selectScopedLayers,
    componentTreeIds,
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
        const templateDefinition = templateDefinitions[screenId];
        const configurationLayers = await loadConfigurationForScreen(screenId, scope, ancestry);
        const runtimeLayers = selectScopedLayers(configurationLayers.runtime, scope, ancestry);
        const formComponents = runtimeLayers.flatMap((layer) => layer.formComponents ?? []);
        componentTreeIds(formComponents);
        // The most specific matching summary layout replaces the previous layout.
        const summaryFields = [...runtimeLayers]
            .reverse()
            .find((layer) => layer.summaryFields)?.summaryFields;
        return {
            summaryFields,
            components: resolveComponentConfiguration(
                configurationLayers.components,
                scope,
                ancestry,
            ),
            presentation: mergeDeclarativePresentation(
                runtimeLayers.flatMap((layer) => (layer.presentation ? [layer.presentation] : [])),
            ),
            formComponents: Object.freeze(formComponents),
            template: resolveTemplateConfiguration(
                configurationLayers.templates,
                scope,
                ancestry,
                screenId,
                templateDefinition.ids[0],
                templateDefinition.ids,
                templateDefinition.sections,
            ),
            composition: resolveScreenComposition(scope, ancestry, screenId, configurationLayers),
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
