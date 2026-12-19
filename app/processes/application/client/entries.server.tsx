import 'server-only';
import type { ScreenConfiguration } from '#app/configuration/snapshot.ts';
import { ApplicationScreenView } from './ApplicationWorkflow';
import { RegistrationEntry } from '#app/screens/application/A101-information-registration/client/screen.tsx';
import { ConfirmationEntry } from '#app/screens/application/A102-confirmation/client/screen.tsx';
import { CompletionEntry } from '#app/screens/application/A103-completion/client/screen.tsx';
import { SCREEN_IDS, type ApplicationScreenId } from '#app/screens/catalogue/identities.ts';

// Keep the ID and its action contract paired. Only the chosen entry crosses the server boundary.
type WorkflowScreens = { [S in ApplicationScreenId]: ScreenConfiguration<S> };
type BrowserScreens = { [S in ApplicationScreenId]: Omit<WorkflowScreens[S], 'next'> };
const entries: {
    readonly [S in ApplicationScreenId]: (screen: BrowserScreens[S]) => React.ReactElement;
} = {
    [SCREEN_IDS.registration]: (screen) => <RegistrationEntry configuration={screen} />,
    [SCREEN_IDS.confirmation]: (screen) => <ConfirmationEntry configuration={screen} />,
    [SCREEN_IDS.completion]: (screen) => <CompletionEntry screenActions={screen.screenActions} />,
};

export function composeApplicationScreen<S extends ApplicationScreenId>(
    resolved: WorkflowScreens[S],
) {
    if (!Object.hasOwn(entries, resolved.screenId)) throw Error('Unknown application screen');
    // The next-screen lists reach the browser once, as the runtime's `next`; the view omits them.
    const { next, ...rest } = resolved;
    void next;
    // TypeScript cannot relate Omit<…> of a generic indexed type to the mapped type; same shape.
    const screen = rest as BrowserScreens[S];
    const entry = entries[resolved.screenId as S](screen);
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
