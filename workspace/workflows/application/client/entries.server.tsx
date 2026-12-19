import 'server-only';
import type { ScreenConfiguration } from '@workspace/configuration-types';
import { ApplicationScreenView } from './ApplicationWorkflow';
import { RegistrationEntry } from '@workspace/screen-registration';
import { ConfirmationEntry } from '@workspace/screen-confirmation';
import { CompletionEntry } from '@workspace/screen-completion';
import { SCREEN_IDS, type ApplicationScreenId } from '#workspace/screen-identities';

// Keep the ID and its action contract paired. Only the chosen entry crosses the server boundary.
type WorkflowScreens = { [S in ApplicationScreenId]: ScreenConfiguration<S> };
const entries: {
    readonly [S in ApplicationScreenId]: (screen: WorkflowScreens[S]) => React.ReactElement;
} = {
    [SCREEN_IDS.registration]: (screen) => <RegistrationEntry configuration={screen} />,
    [SCREEN_IDS.confirmation]: (screen) => <ConfirmationEntry configuration={screen} />,
    [SCREEN_IDS.completion]: (screen) => <CompletionEntry screenActions={screen.screenActions} />,
};

export function composeApplicationScreen<S extends ApplicationScreenId>(
    screen: WorkflowScreens[S],
) {
    if (!Object.hasOwn(entries, screen.screenId)) throw Error('Unknown application screen');
    const entry = entries[screen.screenId](screen);
    const coverageRenderer =
        screen.screenId === SCREEN_IDS.registration
            ? screen.dynamicComponents.find((slot) => slot.id === 'coverage')?.renderer
            : undefined;
    return (
        <ApplicationScreenView
            screenId={screen.screenId}
            template={{ ...screen.template, sectionOrder: [] }}
            components={screen.components}
            sharedComponents={screen.sharedComponents}
            sharedPresentation={screen.rules.sharedPresentation}
            coverageRenderer={coverageRenderer}
        >
            {entry}
        </ApplicationScreenView>
    );
}
