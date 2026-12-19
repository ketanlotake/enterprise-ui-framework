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

/** One menu entry and one URL segment per navigable screen (ADR-043). The portal's catch-all route
 * maps the segment back to the screen; the shell renders the menu from this list. */
export type ScreenNavigation = Readonly<{
    /** URL segment below /<tenant>/<product>; '' is the scope home. */
    path: string;
    /** Message key under `nav` in the shell's messages. */
    label: string;
    /** A permission name from app/configuration/scope.ts; checked by `pnpm verify:config`. */
    permission?: string;
    order: number;
    /** 'focused' hides the main menu and shows the slim task header. */
    layout?: 'standard' | 'focused';
}>;
type Navigable = Extract<Identity, { navigation: unknown }>;
export type NavigableScreenId = Navigable['id'];
export const screenNavigation = Object.freeze(
    screenIdentities
        .flatMap((identity) =>
            'navigation' in identity
                ? [
                      Object.freeze({
                          screenId: identity.id,
                          ...(identity.navigation as ScreenNavigation),
                      }),
                  ]
                : [],
        )
        .sort((a, b) => a.order - b.order),
) as readonly (ScreenNavigation & { screenId: NavigableScreenId })[];
/** The navigable screen for a URL segment list, or undefined (the route then calls notFound). */
export function screenForPath(segments: readonly string[] = []) {
    const path = segments.join('/');
    return screenNavigation.find((entry) => entry.path === path);
}
