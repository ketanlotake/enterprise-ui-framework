import {
    selectDeclarativePresentation,
    mergeComponentConfiguration,
    mergeTemplateConfiguration,
    mergeDeclarativePresentation,
    componentTreeIds,
    mergeComponentEvents,
    type ConfiguredComponent,
    type ResolvedPresentation,
} from '#framework/configuration/index.ts';
import type { ScreenSection, ScreenConfiguration, PresentationElement } from '../snapshot.ts';
import {
    screenMetadata,
    type PreparedScreenRule,
} from '#app/screens/catalogue/catalogue.server.ts';
import { loadScreenRules } from './scope-rules.ts';
import { mergeScreenFlow } from './flow-resolver.ts';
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
    const properties = new Map(Object.entries(componentsFor(rules)));
    const owners = metadata.presentationOwners ?? {};
    function take(id: string) {
        const key = screenId + '.' + id;
        const value = properties.get(key);
        properties.delete(key);
        return value;
    }
    function attach<T extends { id: string }>(descriptor: T): T & ResolvedPresentation {
        const presentation = take(descriptor.id);
        return presentation ? Object.freeze({ ...descriptor, presentation }) : descriptor;
    }
    function elements(ids: readonly string[]): readonly PresentationElement[] | undefined {
        const items = ids.flatMap((id) => {
            const presentation = take(id);
            return presentation ? [Object.freeze({ id, presentation })] : [];
        });
        return items.length ? Object.freeze(items) : undefined;
    }
    function ownedElements(id: string) {
        const items = elements(Object.hasOwn(owners, id) ? (owners[id] ?? []) : []);
        return items ? { elements: items } : {};
    }
    function resolveTree(nodes: readonly ConfiguredComponent[]): readonly ConfiguredComponent[] {
        let changed = false;
        const resolved = nodes.map((node) => {
            let result = attach(node);
            if (result.type === 'group') {
                const children = resolveTree(result.children);
                if (children !== result.children) result = Object.freeze({ ...result, children });
            }
            if (result.type === 'field' && result.button) {
                const button = attach(result.button);
                if (button !== result.button) result = Object.freeze({ ...result, button });
            }
            changed ||= result !== node;
            return result;
        });
        return changed ? Object.freeze(resolved) : nodes;
    }
    const sharedComponents = Object.freeze(
        resolveSharedComponents(
            screenId,
            rules.flatMap(({ apply }) => apply.sharedComponents ?? []),
        ).map(attach),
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
    for (const [position, slot] of [...slots, ...(metadata.fixedComponents ?? [])].entries()) {
        const isDesign = slot.id === design;
        const dynamic = isDesign || slot.id === 'coverage';
        const children = isDesign
            ? formComponents
            : (metadata.fields?.[slot.renderer]?.children ?? []);
        const target = dynamic ? dynamicComponents : commonComponents;
        target.push(
            Object.freeze({
                ...attach(slot),
                position,
                children: Object.freeze(resolveTree(children)),
                ...(slot.id === 'coverage' && summaryFields
                    ? { summaryFields: Object.freeze(summaryFields.map(attach)) }
                    : {}),
                ...ownedElements(slot.id),
            }),
        );
    }
    const bindings =
        metadata.resolveEvents?.(
            commonComponents,
            design && slots.some((slot) => slot.id === design) ? formComponents : [],
            events,
        ) ?? events;
    const chrome = elements(['screen', 'layout']);
    const template = templateFor(screenId, rules);
    // The scope's next-screen lists of this screen's actions, kept apart from the actions so the
    // browser view never repeats them (ADR-045, ADR-047).
    const next = mergeScreenFlow(screenId, metadata.screenActions, rules);
    const screenActions = Object.freeze(
        Object.fromEntries(
            Object.entries(metadata.screenActions).map(([name, authored]) => {
                const presentation = take('action.' + name.toLowerCase());
                // The authored next list is resolved into `next` below, not kept on the action.
                const { next: authoredNext, ...action } = authored as typeof authored & {
                    next?: unknown;
                };
                void authoredNext;
                return [
                    name,
                    Object.freeze({
                        ...action,
                        ...(presentation ? { presentation } : {}),
                        ...ownedElements(name),
                    }),
                ];
            }),
        ),
    ) as ScreenConfiguration<S>['screenActions'];
    if (properties.size)
        throw Error('Unowned screen presentation: ' + [...properties.keys()].join(', '));
    return Object.freeze({
        screenId,
        template: chrome ? Object.freeze({ ...template, elements: chrome }) : template,
        sharedComponents,
        commonComponents: Object.freeze(commonComponents),
        dynamicComponents: Object.freeze(dynamicComponents),
        rules: Object.freeze({
            ...(local ? { presentation: local } : {}),
            ...(shared ? { sharedPresentation: shared } : {}),
            events: bindings,
        }),
        screenActions,
        next,
    });
}

/**
 * One rules load for a write: the field constraints used for validation and the screen's
 * next-screen lists (ADR-045). Never load the same screen's rules twice in one request.
 */
export async function resolveScreenChecks(scope: Scope, screenId: TemplateScreenId) {
    const rules = await selectedRules(scope, screenId);
    return Object.freeze({
        screenId,
        components: componentsFor(rules),
        next: mergeScreenFlow(screenId, screenMetadata[screenId].screenActions, rules),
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
