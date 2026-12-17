import { configurationKey, selectScopedLayers } from './keys.ts';
/** Business-independent, data-only template configuration. */
export type TemplatePatch = Readonly<{
    templateId?: string;
    showProgress?: boolean;
    showSubtitle?: boolean;
    sidebarVisible?: boolean;
    sidebarPosition?: 'left' | 'right' | 'top' | 'bottom';
    headerAlign?: 'start' | 'center';
    actionAlign?: 'start' | 'center' | 'end';
    stickyActions?: boolean;
    density?: 'comfortable' | 'compact';
    maxWidth?: number;
    sectionOrder?: readonly string[];
}>;
export type TemplateLayer = Readonly<{
    tenantId?: string;
    productId?: string;
    screens: Readonly<Record<string, TemplatePatch>>;
}>;
export type ResolvedTemplate = Readonly<Required<TemplatePatch>>;
export type TemplateScope = Readonly<{ tenantId: string; productId: string }>;
export const templateDefaults: Omit<ResolvedTemplate, 'templateId'> = Object.freeze({
    showProgress: true,
    showSubtitle: true,
    sidebarVisible: true,
    sidebarPosition: 'right',
    headerAlign: 'start',
    actionAlign: 'end',
    stickyActions: false,
    density: 'comfortable',
    maxWidth: 1360,
    sectionOrder: Object.freeze([]),
});
const booleanKeys = ['showProgress', 'showSubtitle', 'sidebarVisible', 'stickyActions'];
const allowedPropertyValues: Record<string, readonly string[]> = {
    sidebarPosition: ['left', 'right', 'top', 'bottom'],
    headerAlign: ['start', 'center'],
    actionAlign: ['start', 'center', 'end'],
    density: ['comfortable', 'compact'],
};
export function resolveTemplateConfiguration(
    layers: readonly TemplateLayer[] | Pick<ReadonlyMap<string, TemplateLayer>, 'get'>,
    scope: TemplateScope,
    ancestry: readonly string[],
    screenId: string,
    defaultId: string,
    allowedIds: readonly string[],
    allowedSections: readonly string[] = [],
): ResolvedTemplate {
    if (ancestry.at(-1) !== scope.tenantId || new Set(ancestry).size !== ancestry.length)
        throw Error('Invalid template ancestry');
    if (!allowedIds.includes(defaultId)) throw Error('Unregistered default template: ' + defaultId);
    const registry =
        'get' in layers
            ? layers
            : (() => {
                  const index = new Map<string, TemplateLayer>();
                  for (const layer of layers) {
                      const key = configurationKey(layer.tenantId, layer.productId);
                      if (index.has(key)) throw Error('Duplicate template scope: ' + key);
                      index.set(key, layer);
                  }
                  return index;
              })();
    const selected = selectScopedLayers(registry, scope, ancestry);
    // Array callers retain validation of every supplied layer; indexed runtime validates active layers.
    const patches = selected.flatMap((layer) =>
        layer.screens[screenId] ? [layer.screens[screenId]!] : [],
    );
    const validationPatches =
        'get' in layers
            ? patches
            : layers.flatMap((layer) =>
                  layer.screens[screenId] ? [layer.screens[screenId]!] : [],
              );
    return mergeTemplatePatches(
        patches,
        screenId,
        defaultId,
        allowedIds,
        allowedSections,
        validationPatches,
    );
}

/** Merge already-selected template patches in precedence order. */
export function mergeTemplateConfiguration(
    patches: readonly TemplatePatch[],
    screenId: string,
    defaultId: string,
    allowedIds: readonly string[],
    allowedSections: readonly string[] = [],
): ResolvedTemplate {
    return mergeTemplatePatches(patches, screenId, defaultId, allowedIds, allowedSections, patches);
}

function mergeTemplatePatches(
    patches: readonly TemplatePatch[],
    screenId: string,
    defaultId: string,
    allowedIds: readonly string[],
    allowedSections: readonly string[],
    validationPatches: readonly TemplatePatch[],
): ResolvedTemplate {
    if (!allowedIds.includes(defaultId)) throw Error('Unregistered default template: ' + defaultId);
    for (const patch of validationPatches) {
        for (const [prop, value] of Object.entries(patch)) {
            const valid =
                (booleanKeys.includes(prop) && typeof value === 'boolean') ||
                (Object.hasOwn(allowedPropertyValues, prop) &&
                    typeof value === 'string' &&
                    allowedPropertyValues[prop]!.includes(value)) ||
                (prop === 'templateId' &&
                    typeof value === 'string' &&
                    allowedIds.includes(value)) ||
                (prop === 'maxWidth' &&
                    typeof value === 'number' &&
                    Number.isInteger(value) &&
                    value >= 320 &&
                    value <= 1920) ||
                (prop === 'sectionOrder' &&
                    Array.isArray(value) &&
                    new Set(value).size === value.length &&
                    value.every(
                        (sectionId) =>
                            typeof sectionId === 'string' && allowedSections.includes(sectionId),
                    ));
            if (!valid) throw Error('Invalid template property: ' + screenId + '.' + prop);
        }
    }
    let result: ResolvedTemplate = { ...templateDefaults, templateId: defaultId };
    for (const patch of patches) Object.assign(result, patch);
    if (!Object.isFrozen(result.sectionOrder))
        result = { ...result, sectionOrder: Object.freeze([...result.sectionOrder]) };
    return Object.freeze(result);
}
/** Explicit order is partial: unlisted mandatory slots are appended, never removed. */
export function orderTemplateSections<T extends { id: string }>(
    items: readonly T[],
    sectionOrder: readonly string[],
    componentOrder: (id: string) => number | undefined = () => undefined,
): T[] {
    const rank = new Map(sectionOrder.map((id, index) => [id, index]));
    return items
        .map((item, index) => ({
            item,
            index,
            rank: rank.get(item.id),
            order: componentOrder(item.id) ?? index * 10,
        }))
        .sort(
            (a, b) =>
                (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
                a.order - b.order ||
                a.index - b.index,
        )
        .map(({ item }) => item);
}
