import registration from '../A101-information-registration/configuration.server.ts';
import confirmation from '../A102-confirmation/configuration.server.ts';
import completion from '../A103-completion/configuration.server.ts';
import dashboard from '../A104-dashboard/configuration.server.ts';
import customers from '../A105-customer-search/configuration.server.ts';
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
export type { ScreenOverride, ScreenComposition } from './contracts.ts';
export { screenIdentities } from './identities.ts';
