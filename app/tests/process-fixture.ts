import { resolveProcessEntry, resolveProcessScreen } from '#app/configuration/index.ts';
import type { ConfigurationScope } from '#app/configuration/snapshot.ts';
import type { ApplicationScreenId } from '#app/screens/catalogue/identities.ts';

/** Test shorthand for the application process through the generic process APIs (ADR-047). */
export const resolveApplicationEntry = (
    scope: ConfigurationScope,
    screenId?: ApplicationScreenId,
) => resolveProcessEntry(scope, 'application', screenId);
export const resolveApplicationScreen = <S extends ApplicationScreenId>(
    scope: ConfigurationScope,
    screenId: S,
) => resolveProcessScreen(scope, 'application', screenId);
