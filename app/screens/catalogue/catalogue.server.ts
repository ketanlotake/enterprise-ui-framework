import registration from '../application/A101-information-registration/configuration.server.ts';
import confirmation from '../application/A102-confirmation/configuration.server.ts';
import completion from '../application/A103-completion/configuration.server.ts';
import dashboard from '../home/A104-dashboard/configuration.server.ts';
import customers from '../customer/A105-customer-search/configuration.server.ts';
import registrationRules from '../application/A101-information-registration/rules.server.ts';
import confirmationRules from '../application/A102-confirmation/rules.server.ts';
import completionRules from '../application/A103-completion/rules.server.ts';
import dashboardRules from '../home/A104-dashboard/rules.server.ts';
import customerRules from '../customer/A105-customer-search/rules.server.ts';
import { configurationKey, selectScopedLayers } from '#framework/configuration/index.ts';
import type { PreparedScreenRule, ScreenRuleLoaders, ScreenRuleModule } from './contracts.ts';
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
    id: ScreenId,
    loader: RuleLoader,
    owner: string,
    kind: 'products' | 'tenants',
): Promise<ScreenRuleModule> {
    const rules = (await loader()).default;
    if (rules.screenId !== id || rules.owner !== owner || rules.kind !== kind)
        throw Error('Invalid screen rule ownership: ' + id + '/' + owner);
    return rules;
}

/** Select matching immutable rules directly from their module indexes in scope order. */
export async function loadScreenRules(
    id: ScreenId,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): Promise<readonly PreparedScreenRule[]> {
    if (!Object.hasOwn(screenMetadata, id)) throw Error('Unknown screen: ' + id);
    const loaders = screenRuleLoaders[id];
    if (!loaders) return [];
    const tasks: Promise<ScreenRuleModule>[] = [];
    if (Object.hasOwn(loaders.products, scope.productId))
        tasks.push(readRules(id, loaders.products[scope.productId]!, scope.productId, 'products'));
    for (const tenant of ancestry)
        if (Object.hasOwn(loaders.tenants, tenant))
            tasks.push(readRules(id, loaders.tenants[tenant]!, tenant, 'tenants'));
    const modules = await Promise.all(tasks);
    return selectScopedLayers(
        {
            get(key) {
                let selected: PreparedScreenRule | undefined;
                for (const ruleModule of modules) {
                    const rule = ruleModule.get(key);
                    if (!rule || (rule.when.tenantId && rule.when.tenantId !== scope.tenantId))
                        continue;
                    if (selected) throw Error('Duplicate screen override: ' + id + '/' + key);
                    selected = rule;
                }
                return selected;
            },
        },
        scope,
        ancestry,
    );
}

/** Verification only: visit every registered module, including ineligible scopes. */
export async function loadAllScreenRules(id: ScreenId): Promise<readonly PreparedScreenRule[]> {
    const loaders = screenRuleLoaders[id];
    if (!loaders) return [];
    const modules = await Promise.all([
        ...Object.entries(loaders.products).map(([owner, load]) =>
            readRules(id, load, owner, 'products'),
        ),
        ...Object.entries(loaders.tenants).map(([owner, load]) =>
            readRules(id, load, owner, 'tenants'),
        ),
    ]);
    const rules = modules.flatMap((ruleModule) => ruleModule.rules);
    const keys = new Set<string>();
    for (const rule of rules) {
        const key = configurationKey(rule.tenantId, rule.productId);
        if (keys.has(key)) throw Error('Duplicate screen override: ' + id + '/' + key);
        keys.add(key);
    }
    return rules;
}
export type {
    PreparedScreenRule,
    ScreenOverride,
    ScreenComposition,
    ScreenRule,
} from './contracts.ts';
