import {
    createConfigurationCache,
    configurationKey,
    type ComponentConfiguration,
} from '#framework/configuration';
import {
    tenantPath,
    CONFIGURATION_VERSION,
    supportsScope,
    type TenantId,
    type ProductId,
} from './scope.ts';
import { tenantCatalogue } from './configuration/index.ts';
import { resolvePolicy, type EffectivePolicy } from './configuration/policy.ts';
import {
    createScreenResolver,
    componentCacheStats,
    templateCacheStats,
    templateDefinitions,
} from './configuration/screen-resolver.ts';
import { resolveApplicationComposition } from './configuration/composition.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import { APPLICATION_SCREEN_IDS, type ApplicationScreenId } from '#workspace/screen-identities';
import type {
    ApplicationConfiguration,
    ConfigurationScope,
    PageConfiguration,
} from './snapshot.ts';
export type { EffectivePolicy };
const policies = createConfigurationCache<EffectivePolicy>(() => true, 128);
export const policyCacheStats = policies.stats;
function policyForScope(tenantId: TenantId, productId: ProductId, ancestry: readonly string[]) {
    return policies(configurationKey(CONFIGURATION_VERSION, tenantId, productId), () =>
        resolvePolicy(tenantCatalogue, tenantId, productId, ancestry),
    );
}
export function resolveTenantPolicy(tenantId: TenantId, productId: ProductId) {
    if (!supportsScope(tenantId, productId)) throw Error('Unknown tenant or product');
    return policyForScope(tenantId, productId, tenantPath(tenantId));
}
const pages = createConfigurationCache<PageConfiguration>(() => true, 512);
const applications = createConfigurationCache<ApplicationConfiguration>(() => true, 128);
const payloadMetrics = {
    pages: { count: 0, totalBytes: 0, maxBytes: 0 },
    applications: { count: 0, totalBytes: 0, maxBytes: 0 },
};
function measure<T>(kind: keyof typeof payloadMetrics, value: T): T {
    const bytes = new TextEncoder().encode(JSON.stringify(value)).byteLength,
        metric = payloadMetrics[kind];
    metric.count++;
    metric.totalBytes += bytes;
    metric.maxBytes = Math.max(metric.maxBytes, bytes);
    return value;
}
function validate(scope: ConfigurationScope) {
    if (!supportsScope(scope.tenantId, scope.productId)) throw Error('Unknown configuration scope');
}
export function resolvePageConfiguration(scope: ConfigurationScope, screenId: TemplateScreenId) {
    validate(scope);
    if (!Object.hasOwn(templateDefinitions, screenId)) throw Error('Unknown screen');
    const { tenantId, productId } = scope;
    return pages(configurationKey(CONFIGURATION_VERSION, tenantId, productId, screenId), () => {
        const { components, template } = createScreenResolver(scope).resolve(screenId);
        return measure(
            'pages',
            Object.freeze({
                scope: Object.freeze({ tenantId, productId }),
                screenId,
                // RSC props require a plain object, not the resolver's null-prototype map.
                components: Object.freeze({ ...components }),
                template,
            }),
        );
    });
}
function resolveWorkflowScreens(resolver: ReturnType<typeof createScreenResolver>) {
    const components: Record<string, ComponentConfiguration[string]> = {};
    const templates = {} as Record<ApplicationScreenId, ReturnType<typeof resolver.template>>;
    for (const screenId of APPLICATION_SCREEN_IDS) {
        const screen = resolver.resolve(screenId);
        Object.assign(components, screen.components);
        templates[screenId] = screen.template;
    }
    return { components: Object.freeze(components), templates: Object.freeze(templates) };
}
export function resolveApplicationConfiguration(scope: ConfigurationScope) {
    validate(scope);
    const { tenantId, productId } = scope;
    return applications(configurationKey(CONFIGURATION_VERSION, tenantId, productId), () => {
        const resolver = createScreenResolver(scope);
        const ancestry = resolver.ancestry;
        const policy = policyForScope(tenantId, productId, ancestry);
        const { components, templates } = resolveWorkflowScreens(resolver);
        const config = Object.freeze({
            scope: Object.freeze({ tenantId, productId }),
            ancestry,
            policy,
            components,
            composition: resolveApplicationComposition(scope, ancestry),
            templates,
        });
        return measure('applications', config);
    });
}
export function configurationStats() {
    return Object.freeze({
        pages: pages.stats(),
        applications: applications.stats(),
        policies: policyCacheStats(),
        components: componentCacheStats(),
        templates: templateCacheStats(),
        payloads: Object.freeze({
            pages: Object.freeze({ ...payloadMetrics.pages }),
            applications: Object.freeze({ ...payloadMetrics.applications }),
        }),
    });
}
