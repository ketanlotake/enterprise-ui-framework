import {
    mergeComponentConfiguration,
    mergeTemplateConfiguration,
    mergeDeclarativePresentation,
    componentTreeIds,
    mergeComponentEvents,
} from '#framework/configuration';
import { loadScreenRules, type PreparedScreenRule } from '#workspace/screen-metadata';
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
export async function resolveScreenConfiguration(scope: Scope, screenId: TemplateScreenId) {
    const rules = await selectedRules(scope, screenId);
    const formComponents = rules.flatMap(({ apply }) => apply.formComponents ?? []);
    const events = mergeComponentEvents(
        rules.flatMap(({ apply }) => (apply.events ? [apply.events] : [])),
    );
    componentTreeIds(formComponents, events);
    let summaryFields: PreparedScreenRule['apply']['summaryFields'];
    for (const { apply } of rules) if (apply.summaryFields) summaryFields = apply.summaryFields;
    return {
        summaryFields,
        sharedComponents: resolveSharedComponents(
            screenId,
            rules.flatMap(({ apply }) => apply.sharedComponents ?? []),
        ),
        components: componentsFor(rules),
        presentation: mergeDeclarativePresentation(
            rules.flatMap(({ apply }) => (apply.presentation ? [apply.presentation] : [])),
        ),
        formComponents: Object.freeze(formComponents),
        events,
        template: templateFor(screenId, rules),
        composition: resolveScreenComposition(
            scope.productId,
            screenId,
            rules.flatMap(({ apply }) => apply.composition ?? []),
        ),
    };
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
