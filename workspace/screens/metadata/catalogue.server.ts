// Input: Authored metadata modules for application and standalone screens.
// Flow: Group application and standalone metadata by local identity; combine them.
// Output: Frozen application and complete server screen metadata catalogues.

import registration from './A101-information-registration/metadata.server.ts';
import confirmation from './A102-confirmation/metadata.server.ts';
import completion from './A103-completion/metadata.server.ts';
import dashboard from './A104-dashboard/metadata.server.ts';
import customers from './A105-customer-search/metadata.server.ts';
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
