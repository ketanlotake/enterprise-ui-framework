import registration from '../application/A101-information-registration/configuration.server.ts';
import confirmation from '../application/A102-confirmation/configuration.server.ts';
import completion from '../application/A103-completion/configuration.server.ts';
import dashboard from '../home/A104-dashboard/configuration.server.ts';
import customers from '../customer/A105-customer-search/configuration.server.ts';
/** Small explicit references, grouped by process; no executable UI. Override loaders are generated
 * from file names into ./overrides.generated.ts (ADR-041). */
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
export type ScreenId = keyof typeof screenMetadata;
export type {
    PreparedScreenRule,
    ScreenOverride,
    ScreenOverrideModule,
    ScreenComposition,
    ScreenRule,
    ActionDestination,
} from './contracts.ts';
