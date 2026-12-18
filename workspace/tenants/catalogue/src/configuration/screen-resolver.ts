import {
    selectDeclarativePresentation,
    mergeComponentConfiguration,
    mergeTemplateConfiguration,
    mergeDeclarativePresentation,
    componentTreeIds,
    mergeComponentEvents,
} from '#framework/configuration';
import type { ScreenSection, ScreenConfiguration } from '../snapshot.ts';
import {
    screenMetadata,
    loadScreenRules,
    type PreparedScreenRule,
} from '#workspace/screen-metadata';
import { tenantPath, supportsScope, type TenantId, type ProductId } from '../scope.ts';
import { templateDefinitions, type TemplateScreenId } from './contracts.ts';
import { resolveScreenComposition, resolveSharedComponents } from './composition.ts';
export { templateDefinitions, type TemplateScreenId };

type Scope = Readonly<{ tenantId: TenantId; productId: ProductId }>;

function selectedRules(scope: Scope, screenId: TemplateScreenId) {
    if (!supportsScope(scope.tenantId, scope.productId)) throw Error('Unknown configuration scope');
    return loadScreenRules(screenId, scope, tenantPath(scope.tenantId));
}

function componentsFor(rules: readonly PreparedScreenRule[]) {
    return mergeComponentConfiguration(
        rules.flatMap((rule) => (rule.components ? [rule.components] : [])),
    );
}

function templateFor(screenId: TemplateScreenId, rules: readonly PreparedScreenRule[]) {
    const definition = templateDefinitions[screenId];
    return mergeTemplateConfiguration(
        rules.flatMap(({ apply }) => (apply.template ? [apply.template] : [])),
        screenId,
        definition.ids[0],
        definition.ids,
        definition.sections,
    );
}

/** Stateless resolution; only immutable authored fragments are shared across calls. */
export async function resolveScreenConfiguration<S extends TemplateScreenId>(
    scope: Scope,
    screenId: S,
): Promise<ScreenConfiguration<S>> {
    const rules = await selectedRules(scope, screenId);
    const formComponents = rules.flatMap(({ apply }) => apply.formComponents ?? []);
    const events = mergeComponentEvents(
        rules.flatMap(({ apply }) => (apply.events ? [apply.events] : [])),
    );
    componentTreeIds(formComponents, events);
    let summaryFields: PreparedScreenRule['apply']['summaryFields'];
    for (const { apply } of rules) if (apply.summaryFields) summaryFields = apply.summaryFields;
    const metadata = screenMetadata[screenId];
    const sharedComponents = resolveSharedComponents(
        screenId,
        rules.flatMap(({ apply }) => apply.sharedComponents ?? []),
    );
    const presentation = mergeDeclarativePresentation(
        rules.flatMap(({ apply }) => (apply.presentation ? [apply.presentation] : [])),
    );
    const shared = selectDeclarativePresentation(presentation, (id) =>
        sharedComponents.some((item) => item.id === id),
    );
    const local = selectDeclarativePresentation(presentation, (id) => !id.startsWith('shared.'));
    const slots = resolveScreenComposition(
        scope.productId,
        screenId,
        rules.flatMap(({ apply }) => apply.composition ?? []),
    );
    const commonComponents: ScreenSection[] = [];
    const dynamicComponents: ScreenSection[] = [];
    const design = metadata.composition?.designSlot?.id;
    for (const [position, slot] of slots.entries()) {
        const isDesign = slot.id === design;
        const dynamic = isDesign || slot.id === 'coverage';
        const children = isDesign
            ? formComponents
            : (metadata.fields?.[slot.renderer]?.children ?? []);
        const target = dynamic ? dynamicComponents : commonComponents;
        target.push(
            Object.freeze({
                ...slot,
                position,
                children: Object.freeze(children),
                ...(slot.id === 'coverage' && summaryFields ? { summaryFields } : {}),
            }),
        );
    }
    const bindings =
        metadata.resolveEvents?.(
            commonComponents,
            design && slots.some((slot) => slot.id === design) ? formComponents : [],
            events,
        ) ?? events;
    return Object.freeze({
        screenId,
        components: Object.freeze({ ...componentsFor(rules) }),
        template: templateFor(screenId, rules),
        sharedComponents,
        commonComponents: Object.freeze(commonComponents),
        dynamicComponents: Object.freeze(dynamicComponents),
        rules: Object.freeze({
            ...(local ? { presentation: local } : {}),
            ...(shared ? { sharedPresentation: shared } : {}),
            events: bindings,
        }),
        screenActions: metadata.screenActions,
    });
}

/** Validation needs component constraints, not template, form tree or composition. */
export async function resolvePresentation(
    tenantId: TenantId,
    productId: ProductId,
    screenId: TemplateScreenId,
) {
    return componentsFor(await selectedRules({ tenantId, productId }, screenId));
}

export async function resolveScreenTemplate(
    tenantId: TenantId,
    productId: ProductId,
    screenId: TemplateScreenId,
) {
    return templateFor(screenId, await selectedRules({ tenantId, productId }, screenId));
}
