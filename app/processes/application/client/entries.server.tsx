import 'server-only';
import type { ScreenConfiguration } from '#app/configuration/snapshot.ts';
import { ApplicationScreenView } from './ApplicationWorkflow';
import { RegistrationEntry } from '#app/screens/application/A101-information-registration/client/screen.tsx';
import { ConfirmationEntry } from '#app/screens/application/A102-confirmation/client/screen.tsx';
import { CompletionEntry } from '#app/screens/application/A103-completion/client/screen.tsx';
import { SCREEN_IDS, type ApplicationScreenId } from '#app/screens/catalogue/identities.ts';

// Keep the ID and its action contract paired. Only the chosen entry crosses the server boundary.
type WorkflowScreens = { [S in ApplicationScreenId]: ScreenConfiguration<S> };
const entries: {
    readonly [S in ApplicationScreenId]: (screen: WorkflowScreens[S]) => React.ReactElement;
} = {
    [SCREEN_IDS.registration]: (screen) => <RegistrationEntry configuration={screen} />,
    [SCREEN_IDS.confirmation]: (screen) => <ConfirmationEntry configuration={screen} />,
    [SCREEN_IDS.completion]: (screen) => <CompletionEntry screenActions={screen.screenActions} />,
};

/**
 * The next-screen lists reach the browser once, as the workflow's `next` (ADR-045); the screen's
 * own components never read them, so they are left out of the view's props.
 */
function withoutNext<S extends ApplicationScreenId>(
    screen: WorkflowScreens[S],
): WorkflowScreens[S] {
    const screenActions = Object.fromEntries(
        Object.entries(screen.screenActions).map(([name, action]) => {
            const { next, ...rest } = action as { next?: unknown };
            return [name, next === undefined ? action : Object.freeze(rest)];
        }),
    );
    return Object.freeze({ ...screen, screenActions }) as WorkflowScreens[S];
}

export function composeApplicationScreen<S extends ApplicationScreenId>(
    resolved: WorkflowScreens[S],
) {
    if (!Object.hasOwn(entries, resolved.screenId)) throw Error('Unknown application screen');
    const screen = withoutNext(resolved);
    const entry = entries[screen.screenId](screen);
    const coverageRenderer =
        screen.screenId === SCREEN_IDS.registration
            ? screen.dynamicComponents.find((slot) => slot.id === 'coverage')?.renderer
            : undefined;
    return (
        <ApplicationScreenView configuration={screen} coverageRenderer={coverageRenderer}>
            {entry}
        </ApplicationScreenView>
    );
}
