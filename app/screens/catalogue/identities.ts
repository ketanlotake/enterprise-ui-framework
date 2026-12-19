import { identity as registration } from '../application/A101-information-registration/identity.ts';
import { identity as confirmation } from '../application/A102-confirmation/identity.ts';
import { identity as completion } from '../application/A103-completion/identity.ts';
import { identity as dashboard } from '../home/A104-dashboard/identity.ts';
import { identity as customers } from '../customer/A105-customer-search/identity.ts';
// Identity assembly derived from local descriptors; no repeated IDs.
const applicationScreens = Object.freeze([registration, confirmation, completion] as const);
export const screenIdentities = Object.freeze([
    ...applicationScreens,
    dashboard,
    customers,
] as const);
type Identity = (typeof screenIdentities)[number];
export const SCREEN_IDS = Object.freeze(
    Object.fromEntries(screenIdentities.map((identity) => [identity.key, identity.id])),
) as { readonly [I in Identity as I['key']]: I['id'] };
export const APPLICATION_SCREEN_IDS = Object.freeze(applicationScreens.map((screen) => screen.id));
export type ApplicationScreenId = (typeof APPLICATION_SCREEN_IDS)[number];
export type ScreenId = (typeof screenIdentities)[number]['id'];
