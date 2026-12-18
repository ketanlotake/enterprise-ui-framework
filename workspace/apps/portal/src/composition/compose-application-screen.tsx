import 'server-only';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { ApplicationScreenView } from '@company/application';
import { RegistrationEntry } from '@workspace/screen-registration';
import { ConfirmationEntry } from '@workspace/screen-confirmation';
import { CompletionEntry } from '@workspace/screen-completion';
import { SCREEN_IDS } from '#workspace/screen-identities';

function screenEntry(screen: ActiveScreenConfiguration) {
    switch (screen.screenId) {
        case SCREEN_IDS.registration:
            return <RegistrationEntry configuration={screen} />;
        case SCREEN_IDS.confirmation:
            return <ConfirmationEntry configuration={screen} />;
        case SCREEN_IDS.completion:
            return <CompletionEntry screenActions={screen.screenActions} />;
        default:
            throw Error('Unknown application screen');
    }
}

export function composeApplicationScreen(screen: ActiveScreenConfiguration) {
    const entry = screenEntry(screen);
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
