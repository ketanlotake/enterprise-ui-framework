// Input: Validated tenant/product scope and, for pages, screen ID.
// Flow: Resolve only requested screens; combine policy/templates/components; cache snapshots.
// Output: Page or application configuration and configuration metrics.

import {
    createConfigurationCache,
    configurationKey,
    type ComponentConfiguration,
} from '#framework/configuration';
import { tenantPath, CONFIGURATION_VERSION, supportsScope } from './scope.ts';
import { resolveTenantPolicy, policyCacheStats } from './hierarchy.ts';
import { resolvePresentation, componentCacheStats } from './component-configuration.ts';
import {
    resolveScreenTemplate,
    templateCacheStats,
    templateDefinitions,
} from './template-configuration.ts';
import { resolveApplicationComposition } from './configuration/composition.ts';
import type { TemplateScreenId } from './configuration/contracts.ts';
import { APPLICATION_SCREEN_IDS, type ApplicationScreenId } from '#workspace/screen-identities';
import type {
    ApplicationConfiguration,
    ConfigurationScope,
    PageConfiguration,
} from './snapshot.ts';
// Separate bounded caches for page and workflow snapshots.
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
// Reject unsupported scope before constructing a snapshot.
function validate(scope: ConfigurationScope) {
    if (!supportsScope(scope.tenantId, scope.productId)) throw Error('Unknown configuration scope');
}
function scopedComponents(
    scope: ConfigurationScope,
    ids: readonly TemplateScreenId[],
): ComponentConfiguration {
    // Plain objects for RSC; merge only the requested screens.
    return Object.freeze(
        Object.assign(
            {},
            ...ids.map((id) => resolvePresentation(scope.tenantId, scope.productId, id)),
        ),
    );
}
// Standalone screen: resolve only its own configuration.
export function resolvePageConfiguration(scope: ConfigurationScope, screenId: TemplateScreenId) {
    validate(scope);
    if (!Object.hasOwn(templateDefinitions, screenId)) throw Error('Unknown screen');
    const { tenantId, productId } = scope;
    return pages(configurationKey(CONFIGURATION_VERSION, tenantId, productId, screenId), () =>
        measure(
            'pages',
            Object.freeze({
                scope: Object.freeze({ tenantId, productId }),
                screenId,
                components: scopedComponents(scope, [screenId]),
                template: resolveScreenTemplate(tenantId, productId, screenId),
            }),
        ),
    );
}
function resolveWorkflowTemplates(
    tenantId: ConfigurationScope['tenantId'],
    productId: ConfigurationScope['productId'],
) {
    const templates = {} as Record<ApplicationScreenId, ReturnType<typeof resolveScreenTemplate>>;
    for (const screenId of APPLICATION_SCREEN_IDS)
        templates[screenId] = resolveScreenTemplate(tenantId, productId, screenId);
    return Object.freeze(templates);
}
// Application journey: resolve the policy and its workflow screens.
export function resolveApplicationConfiguration(scope: ConfigurationScope) {
    validate(scope);
    const { tenantId, productId } = scope;
    return applications(configurationKey(CONFIGURATION_VERSION, tenantId, productId), () => {
        const config = Object.freeze({
            scope: Object.freeze({ tenantId, productId }),
            ancestry: tenantPath(tenantId),
            policy: resolveTenantPolicy(tenantId, productId),
            components: scopedComponents(scope, APPLICATION_SCREEN_IDS),
            composition: resolveApplicationComposition(scope, tenantPath(tenantId)),
            templates: resolveWorkflowTemplates(tenantId, productId),
        });
        return measure('applications', config);
    });
}
// Observability: expose cache and payload statistics.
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
