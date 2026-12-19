import registration from '../A101-information-registration/configuration.server.ts';
import confirmation from '../A102-confirmation/configuration.server.ts';
import completion from '../A103-completion/configuration.server.ts';
import dashboard from '../A104-dashboard/configuration.server.ts';
import customers from '../A105-customer-search/configuration.server.ts';
import registrationRules from '../A101-information-registration/rules.server.ts';
import confirmationRules from '../A102-confirmation/rules.server.ts';
import completionRules from '../A103-completion/rules.server.ts';
import dashboardRules from '../A104-dashboard/rules.server.ts';
import customerRules from '../A105-customer-search/rules.server.ts';
import type { ScreenRule, ScreenRuleLoaders } from './contracts.ts';
/** Small explicit references, grouped by journey; no generated registries or executable UI. */
export const applicationMetadata = Object.freeze({
    [registration.identity.id]: registration,
    [confirmation.identity.id]: confirmation,
    [completion.identity.id]: completion,
});
const standaloneMetadata = Object.freeze({
    [dashboard.identity.id]: dashboard,
    [customers.identity.id]: customers,
});
export const screenMetadata = Object.freeze({ ...applicationMetadata, ...standaloneMetadata });
/** Only loader references are assembled here; rule data is loaded on demand. */
export const screenRuleLoaders: Readonly<
    Partial<Record<keyof typeof screenMetadata, ScreenRuleLoaders>>
> = Object.freeze({
    [registration.identity.id]: registrationRules,
    [confirmation.identity.id]: confirmationRules,
    [completion.identity.id]: completionRules,
    [dashboard.identity.id]: dashboardRules,
    [customers.identity.id]: customerRules,
});

type ScreenId = keyof typeof screenMetadata;
type RuleLoader = ScreenRuleLoaders['products'][string];

async function readRules(
    loader: RuleLoader,
    owner: string,
    kind: 'products' | 'tenants',
): Promise<readonly ScreenRule[]> {
    const rules = (await loader()).default;
    if (!rules.length) throw Error('Empty screen rule module: ' + owner);
    for (const { when } of rules) {
        if (
            (when.tenantId && when.tenantGroup) ||
            (kind === 'products' && when.productId !== owner) ||
            (kind === 'tenants' &&
                (when.productId !== undefined || (when.tenantId ?? when.tenantGroup) !== owner))
        )
            throw Error('Invalid screen rule ownership: ' + owner);
    }
    return rules;
}

export async function loadScreenRules(
    id: ScreenId,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): Promise<readonly ScreenRule[]> {
    const loaders = screenRuleLoaders[id];
    if (!loaders) return [];
    const tasks: Promise<readonly ScreenRule[]>[] = [];
    if (Object.hasOwn(loaders.products, scope.productId))
        tasks.push(readRules(loaders.products[scope.productId]!, scope.productId, 'products'));
    for (const tenant of ancestry)
        if (Object.hasOwn(loaders.tenants, tenant))
            tasks.push(readRules(loaders.tenants[tenant]!, tenant, 'tenants'));
    // Product modules can also contain exact-tenant and group exceptions.
    // Match them here so callers receive only applicable fragments.
    return (await Promise.all(tasks))
        .flat()
        .filter(
            ({ when }) =>
                (!when.productId || when.productId === scope.productId) &&
                (!when.tenantId || when.tenantId === scope.tenantId) &&
                (!when.tenantGroup || ancestry.includes(when.tenantGroup)),
        );
}

/** Verification only: visit every registered module, including ineligible scopes. */
export async function loadAllScreenRules(id: ScreenId): Promise<readonly ScreenRule[]> {
    const loaders = screenRuleLoaders[id];
    if (!loaders) return [];
    return (
        await Promise.all([
            ...Object.entries(loaders.products).map(([owner, load]) =>
                readRules(load, owner, 'products'),
            ),
            ...Object.entries(loaders.tenants).map(([owner, load]) =>
                readRules(load, owner, 'tenants'),
            ),
        ])
    ).flat();
}
export type { ScreenOverride, ScreenComposition, ScreenRule } from './contracts.ts';
