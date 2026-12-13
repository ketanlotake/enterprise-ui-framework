import {
    createConfigurationCache,
    configurationKey,
    resolveComponentConfiguration,
    resolveTemplateConfiguration,
    selectScopedLayers,
    type ComponentConfiguration,
    type ResolvedTemplate,
} from '#framework/configuration';
import {
    CONFIGURATION_VERSION,
    tenantPath,
    supportsScope,
    type TenantId,
    type ProductId,
} from '../scope.ts';
import { templateDefinitions, type TemplateScreenId } from './contracts.ts';
import { configurationForScreen } from './layers.ts';
export { templateDefinitions, type TemplateScreenId };

const components = createConfigurationCache<ComponentConfiguration>(() => true, 128);
const templates = createConfigurationCache<ResolvedTemplate>(() => true, 512);
export const componentCacheStats = components.stats;
export const templateCacheStats = templates.stats;

/** Resolve one validated tenant/product scope; each screen retains its own cache key. */
export function createScreenResolver(scope: { tenantId: TenantId; productId: ProductId }) {
    const { tenantId, productId } = scope;
    if (!supportsScope(tenantId, productId)) throw Error('Unknown configuration scope');
    const ancestry = tenantPath(tenantId);

    function presentation(screenId: TemplateScreenId) {
        return components(
            configurationKey(CONFIGURATION_VERSION, tenantId, productId, screenId),
            () =>
                resolveComponentConfiguration(
                    selectScopedLayers(
                        configurationForScreen(screenId).components,
                        scope,
                        ancestry,
                    ),
                    scope,
                    ancestry,
                ),
        );
    }

    function template(screenId: TemplateScreenId) {
        if (!Object.hasOwn(templateDefinitions, screenId)) throw Error('Unknown template scope');
        const def = templateDefinitions[screenId];
        return templates(
            configurationKey(CONFIGURATION_VERSION, tenantId, productId, screenId),
            () =>
                resolveTemplateConfiguration(
                    selectScopedLayers(
                        configurationForScreen(screenId).templates,
                        scope,
                        ancestry,
                    ),
                    scope,
                    ancestry,
                    screenId,
                    def.ids[0],
                    def.ids,
                    def.sections,
                ),
        );
    }

    function resolve(screenId: TemplateScreenId) {
        return { components: presentation(screenId), template: template(screenId) };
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
    if (!supportsScope(tenantId, productId)) throw Error('Unknown template scope');
    return createScreenResolver({ tenantId, productId }).template(screenId);
}
