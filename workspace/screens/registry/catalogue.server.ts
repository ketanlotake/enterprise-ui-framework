import registration, {
    ruleLoaders as registrationRules,
} from '../A101-information-registration/configuration.server.ts';
import confirmation, {
    ruleLoaders as confirmationRules,
} from '../A102-confirmation/configuration.server.ts';
import completion, {
    ruleLoaders as completionRules,
} from '../A103-completion/configuration.server.ts';
import dashboard, {
    ruleLoaders as dashboardRules,
} from '../A104-dashboard/configuration.server.ts';
import customers, {
    ruleLoaders as customerRules,
} from '../A105-customer-search/configuration.server.ts';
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
    kind: 'products' | 'tenants' | 'overrides',
): Promise<readonly ScreenRule[]> {
    const rules = (await loader()).default;
    if (!rules.length) throw Error('Empty screen rule module: ' + owner);
    for (const { when } of rules) {
        const tenant = when.tenantId ?? when.tenantGroup;
        if (
            (when.tenantId !== undefined && when.tenantGroup !== undefined) ||
            (kind === 'products' && (when.productId !== owner || tenant !== undefined)) ||
            (kind === 'overrides' && (when.productId !== owner || tenant === undefined)) ||
            (kind === 'tenants' && (when.productId !== undefined || tenant !== owner))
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
    if (loaders.overrides && Object.hasOwn(loaders.overrides, scope.productId))
        tasks.push(readRules(loaders.overrides[scope.productId]!, scope.productId, 'overrides'));
    for (const tenant of ancestry)
        if (Object.hasOwn(loaders.tenants, tenant))
            tasks.push(readRules(loaders.tenants[tenant]!, tenant, 'tenants'));
    return (await Promise.all(tasks)).flat();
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
            ...Object.entries(loaders.overrides ?? {}).map(([owner, load]) =>
                readRules(load, owner, 'overrides'),
            ),
            ...Object.entries(loaders.tenants).map(([owner, load]) =>
                readRules(load, owner, 'tenants'),
            ),
        ])
    ).flat();
}
export type { ScreenOverride, ScreenComposition, ScreenRule } from './contracts.ts';
export { screenIdentities } from './identities.ts';
export {
    registrationActions,
    registrationPanelFields,
} from '../A101-information-registration/configuration.server.ts';
