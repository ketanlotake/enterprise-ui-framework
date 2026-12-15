import registration from '../A101-information-registration/configuration.server.ts';
import confirmation from '../A102-confirmation/configuration.server.ts';
import completion from '../A103-completion/configuration.server.ts';
import dashboard from '../A104-dashboard/configuration.server.ts';
import customers from '../A105-customer-search/configuration.server.ts';
import type { ScreenRule } from './contracts.ts';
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
type RuleLoader = () => Promise<{ default: ScreenRule }>;

async function readRule(
    loader: RuleLoader,
    productId?: string,
    tenant?: string,
    exactTenant?: string,
): Promise<readonly ScreenRule[]> {
    const rule = (await loader()).default;
    const { when, apply } = rule;
    if (
        when.productId !== productId ||
        (when.tenantId ?? when.tenantGroup) !== tenant ||
        (when.tenantId !== undefined && when.tenantGroup !== undefined) ||
        !apply ||
        !Object.keys(apply).length
    )
        throw Error('Invalid screen scope rule: ' + productId + '/' + tenant);
    if (exactTenant !== undefined && when.tenantId !== undefined && when.tenantId !== exactTenant)
        return [];
    return [rule];
}

/** Select the screen before any scoped recipe imports are started. */
export async function loadScreenRules(
    id: ScreenId,
    scope: { tenantId: string; productId: string },
    ancestry: readonly string[],
): Promise<readonly ScreenRule[]> {
    const { products, tenants, overrides } = screenMetadata[id].ruleLoaders ?? {};
    const tasks: Promise<readonly ScreenRule[]>[] = [];
    if (products && Object.hasOwn(products, scope.productId))
        tasks.push(readRule(products[scope.productId]!, scope.productId, undefined, scope.tenantId));
    const combined =
        overrides && Object.hasOwn(overrides, scope.productId)
            ? overrides[scope.productId]
            : undefined;
    for (const tenant of ancestry) {
        if (tenants && Object.hasOwn(tenants, tenant))
            tasks.push(readRule(tenants[tenant]!, undefined, tenant, scope.tenantId));
        if (combined && Object.hasOwn(combined, tenant))
            tasks.push(readRule(combined[tenant]!, scope.productId, tenant, scope.tenantId));
    }
    return (await Promise.all(tasks)).flat();
}

/** Verification only: visit all registered scope recipes for the owning screen. */
export async function loadAllScreenRules(id: ScreenId): Promise<readonly ScreenRule[]> {
    const { products, tenants, overrides } = screenMetadata[id].ruleLoaders ?? {};
    return (
        await Promise.all([
            ...Object.entries(products ?? {}).map(([product, load]) => readRule(load, product)),
            ...Object.entries(tenants ?? {}).map(([tenant, load]) =>
                readRule(load, undefined, tenant),
            ),
            ...Object.entries(overrides ?? {}).flatMap(([product, byTenant]) =>
                Object.entries(byTenant).map(([tenant, load]) => readRule(load, product, tenant)),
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
