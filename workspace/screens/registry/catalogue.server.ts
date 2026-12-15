import registration from '../A101-information-registration/configuration.server.ts';
import confirmation from '../A102-confirmation/configuration.server.ts';
import completion from '../A103-completion/configuration.server.ts';
import dashboard from '../A104-dashboard/configuration.server.ts';
import customers from '../A105-customer-search/configuration.server.ts';
import type { ScreenRule, ScreenRulePack } from './contracts.ts';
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

type ScreenId = keyof typeof screenMetadata;
type RuleLoader = () => Promise<{ default: ScreenRulePack }>;
type Loaders = Readonly<Record<string, RuleLoader>>;

/** Literal imports indexed by business scope, not by screen or a filesystem path. */
export const scopeRuleLoaders: Readonly<{
    products: Loaders;
    tenants: Loaders;
    overrides: Readonly<Record<string, Loaders>>;
}> = Object.freeze({
    products: Object.freeze({ life: () => import('./configuration/products/life.ts') }),
    tenants: Object.freeze({
        delta: () => import('./configuration/tenants/delta.ts'),
        'delta-12': () => import('./configuration/tenants/delta-12.ts'),
    }),
    overrides: Object.freeze({
        life: Object.freeze({
            delta: () => import('./configuration/overrides/life.delta.ts'),
            'delta-12': () => import('./configuration/overrides/life.delta-12.ts'),
        }),
        health: Object.freeze({
            'delta-20': () => import('./configuration/overrides/health.delta-20.ts'),
        }),
    }),
});

async function readRule(
    loader: RuleLoader,
    id: ScreenId,
    productId?: string,
    tenant?: string,
    exactTenant?: string,
): Promise<readonly ScreenRule[]> {
    const { when, screens } = (await loader()).default;
    if (
        when.productId !== productId ||
        (when.tenantId ?? when.tenantGroup) !== tenant ||
        (when.tenantId !== undefined && when.tenantGroup !== undefined)
    )
        throw Error('Invalid scope rule pack: ' + productId + '/' + tenant);
    // The compiler checks every screen key; requests only select the active screen.
    if (
        exactTenant === undefined &&
        (!Object.keys(screens).length ||
            Object.entries(screens).some(
                ([screen, apply]) => !Object.hasOwn(screenMetadata, screen) || !apply,
            ))
    )
        throw Error('Invalid screen entries in scope rule pack: ' + productId + '/' + tenant);
    if (exactTenant !== undefined && when.tenantId !== undefined && when.tenantId !== exactTenant)
        return [];
    const apply = Object.hasOwn(screens, id) ? screens[id] : undefined;
    return apply ? [{ when, apply }] : [];
}

export async function loadScreenRules(
    id: ScreenId,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): Promise<readonly ScreenRule[]> {
    const { products, tenants, overrides } = scopeRuleLoaders;
    const tasks: Promise<readonly ScreenRule[]>[] = [];
    if (Object.hasOwn(products, scope.productId))
        tasks.push(
            readRule(products[scope.productId]!, id, scope.productId, undefined, scope.tenantId),
        );
    const combined = Object.hasOwn(overrides, scope.productId)
        ? overrides[scope.productId]
        : undefined;
    for (const tenant of ancestry) {
        if (Object.hasOwn(tenants, tenant))
            tasks.push(readRule(tenants[tenant]!, id, undefined, tenant, scope.tenantId));
        if (combined && Object.hasOwn(combined, tenant))
            tasks.push(readRule(combined[tenant]!, id, scope.productId, tenant, scope.tenantId));
    }
    return (await Promise.all(tasks)).flat();
}

/** Verification only: visit every registered scope pack, including ineligible scopes. */
export async function loadAllScreenRules(id: ScreenId): Promise<readonly ScreenRule[]> {
    const { products, tenants, overrides } = scopeRuleLoaders;
    return (
        await Promise.all([
            ...Object.entries(products).map(([product, load]) => readRule(load, id, product)),
            ...Object.entries(tenants).map(([tenant, load]) =>
                readRule(load, id, undefined, tenant),
            ),
            ...Object.entries(overrides).flatMap(([product, byTenant]) =>
                Object.entries(byTenant).map(([tenant, load]) =>
                    readRule(load, id, product, tenant),
                ),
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
