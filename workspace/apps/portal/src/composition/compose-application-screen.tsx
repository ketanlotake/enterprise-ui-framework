import 'server-only';
import type { ApplicationInput } from '@company/data-access';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { ApplicationScreenView } from '@company/application';
import { composeRegistration } from '@workspace/compose-registration';
import { composeConfirmation } from '@workspace/compose-confirmation';
import { composeCompletion } from '@workspace/compose-completion';
import { SCREEN_IDS, type ApplicationScreenId } from '#workspace/screen-identities';
import type { ReactNode } from 'react';
import { selectDeclarativePresentation } from '@framework/configuration';

type ComposedEntry = { entry: ReactNode; coverageRenderer?: string };
type Composer = (
    screen: ActiveScreenConfiguration,
    payment?: ApplicationInput['payment'],
    receiptId?: string | null,
) => ComposedEntry;

/** Explicit server-only references; no full configuration or screen logic in the registry. */
const composers: Readonly<Record<ApplicationScreenId, Composer>> = Object.freeze({
    [SCREEN_IDS.registration]: composeRegistration,
    [SCREEN_IDS.confirmation]: composeConfirmation,
    [SCREEN_IDS.completion]: composeCompletion,
});

export function composeApplicationScreen(
    screen: ActiveScreenConfiguration,
    payment?: ApplicationInput['payment'],
    receiptId?: string | null,
) {
    const { entry, coverageRenderer } = composers[screen.screenId](screen, payment, receiptId);
    return (
        <ApplicationScreenView
            screenId={screen.screenId}
            template={{ ...screen.template, sectionOrder: [] }}
            components={screen.components}
            sharedComponents={screen.sharedComponents}
            sharedPresentation={selectDeclarativePresentation(screen.presentation, (id) =>
                screen.sharedComponents.some((component) => component.id === id),
            )}
            coverageRenderer={coverageRenderer}
        >
            {entry}
        </ApplicationScreenView>
    );
}
