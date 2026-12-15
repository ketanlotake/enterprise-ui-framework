import {
    configurationKey,
    indexScopedLayers,
    type ComponentLayer,
    type TemplateLayer,
    componentTreeIds,
} from '#framework/configuration';
/** Index each screen independently; normal page resolution never merges another screen's patches. */
import {
    loadScreenRules,
    screenMetadata,
    type ScreenOverride,
    type ScreenRule,
} from '#workspace/screen-metadata';
import type { TemplateScreenId } from './contracts.ts';
export function rulePatch({ when, apply }: ScreenRule): ScreenOverride {
    return { tenantId: when.tenantId ?? when.tenantGroup, productId: when.productId, ...apply };
}

export function configurationForScreen(id: TemplateScreenId, rules: readonly ScreenRule[]) {
    if (!Object.hasOwn(screenMetadata, id)) throw Error('Unknown screen: ' + id);
    const screen = screenMetadata[id];
    const patches = rules.map(rulePatch);
    const scopes = new Set<string>();
    for (const patch of patches) {
        const key = configurationKey(patch.tenantId, patch.productId);
        if (scopes.has(key)) throw Error('Duplicate screen override: ' + id + '/' + key);
        scopes.add(key);
    }
    const components: ComponentLayer[] = patches.flatMap((p) =>
        p.components
            ? [
                  {
                      tenantId: p.tenantId,
                      productId: p.productId,
                      components: Object.fromEntries(
                          Object.entries(p.components)
                              .filter(([, v]) => v !== undefined)
                              .map(([local, v]) => [id + '.' + local, v]),
                      ) as ComponentLayer['components'],
                  },
              ]
            : [],
    );
    const templates: TemplateLayer[] = [
        { screens: { [id]: { templateId: screen.templates[0] } } },
        ...patches.flatMap((p) =>
            p.template
                ? [{ tenantId: p.tenantId, productId: p.productId, screens: { [id]: p.template } }]
                : [],
        ),
    ];
    const compositions = patches.flatMap((p) =>
        p.composition
            ? [{ tenantId: p.tenantId, productId: p.productId, operations: p.composition }]
            : [],
    );
    const runtime = patches.flatMap((p) => {
        if (p.formComponents) componentTreeIds(p.formComponents);
        return p.presentation || p.formComponents
            ? [
                  {
                      tenantId: p.tenantId,
                      productId: p.productId,
                      presentation: p.presentation,
                      formComponents: p.formComponents,
                  },
              ]
            : [];
    });
    return Object.freeze({
        runtime: indexScopedLayers(runtime),
        components: indexScopedLayers(components),
        templates: indexScopedLayers(templates),
        composition: indexScopedLayers(compositions),
    });
}
/** Only matched rule fragments are composed; exact tenant rules do not inherit. */
export async function loadConfigurationForScreen(
    id: TemplateScreenId,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
) {
    if (!Object.hasOwn(screenMetadata, id)) throw Error('Unknown screen: ' + id);
    const rules = await loadScreenRules(id, scope, ancestry);
    return configurationForScreen(
        id,
        rules.filter(
            ({ when }) =>
                (!when.productId || when.productId === scope.productId) &&
                (!when.tenantId || when.tenantId === scope.tenantId) &&
                (!when.tenantGroup || ancestry.includes(when.tenantGroup)),
        ),
    );
}
