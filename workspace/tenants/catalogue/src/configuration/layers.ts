import {
    configurationKey,
    indexScopedLayers,
    type ComponentLayer,
    type TemplateLayer,
} from '#framework/configuration';
/** Index each screen independently; normal page resolution never merges another screen's patches. */
import { screenMetadata, type ScreenOverride } from '#workspace/screen-metadata';
import type { TemplateScreenId } from './contracts.ts';
function screenIndexes(id: TemplateScreenId) {
    if (!Object.hasOwn(screenMetadata, id)) throw Error('Unknown screen: ' + id);
    const screen = screenMetadata[id];
    const patches = screen.overrides as readonly ScreenOverride[];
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
    return Object.freeze({
        components: indexScopedLayers(components),
        templates: indexScopedLayers(templates),
        composition: indexScopedLayers(compositions),
    });
}
// Construct the finite definition index once; no request can add entries.
const perScreen = Object.freeze(
    Object.fromEntries(
        (Object.keys(screenMetadata) as TemplateScreenId[]).map((id) => [id, screenIndexes(id)]),
    ),
) as Readonly<Record<TemplateScreenId, ReturnType<typeof screenIndexes>>>;
export function configurationForScreen(id: TemplateScreenId) {
    if (!Object.hasOwn(perScreen, id)) throw Error('Unknown screen: ' + id);
    return perScreen[id];
}
