import {
    configurationKey,
    indexScopedLayers,
    type ComponentLayer,
    type TemplateLayer,
    componentTreeIds,
    summaryFieldIds,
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
    const scopeKeys = new Set<string>();
    for (const patch of patches) {
        const key = configurationKey(patch.tenantId, patch.productId);
        if (scopeKeys.has(key)) throw Error('Duplicate screen override: ' + id + '/' + key);
        scopeKeys.add(key);
    }
    const components: ComponentLayer[] = patches.flatMap((patch) =>
        patch.components
            ? [
                  {
                      tenantId: patch.tenantId,
                      productId: patch.productId,
                      components: Object.fromEntries(
                          Object.entries(patch.components)
                              .filter(([, presentation]) => presentation !== undefined)
                              .map(([localId, presentation]) => [id + '.' + localId, presentation]),
                      ) as ComponentLayer['components'],
                  },
              ]
            : [],
    );
    const templates: TemplateLayer[] = [
        { screens: { [id]: { templateId: screen.templates[0] } } },
        ...patches.flatMap((patch) =>
            patch.template
                ? [
                      {
                          tenantId: patch.tenantId,
                          productId: patch.productId,
                          screens: { [id]: patch.template },
                      },
                  ]
                : [],
        ),
    ];
    const compositions = patches.flatMap((patch) =>
        patch.composition
            ? [
                  {
                      tenantId: patch.tenantId,
                      productId: patch.productId,
                      operations: patch.composition,
                  },
              ]
            : [],
    );
    const runtimeLayers = patches.flatMap((patch) => {
        if (patch.formComponents) componentTreeIds(patch.formComponents);
        if (patch.summaryFields) summaryFieldIds(patch.summaryFields);
        return patch.presentation || patch.formComponents || patch.summaryFields
            ? [
                  {
                      tenantId: patch.tenantId,
                      productId: patch.productId,
                      presentation: patch.presentation,
                      formComponents: patch.formComponents,
                      summaryFields: patch.summaryFields,
                  },
              ]
            : [];
    });
    return Object.freeze({
        runtime: indexScopedLayers(runtimeLayers),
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
