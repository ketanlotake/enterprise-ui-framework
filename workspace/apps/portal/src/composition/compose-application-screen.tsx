import 'server-only';
import type { ApplicationInput } from '@company/data-access';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { ApplicationScreenView } from '@company/application';
import { RegistrationEntry } from '@workspace/screen-registration';
import { ConfirmationEntry } from '@workspace/screen-confirmation';
import { CompletionEntry } from '@workspace/screen-completion';
import { SCREEN_IDS } from '#workspace/screen-identities';
import { panelTitles } from '@workspace/application-sections';

function screenEntry(
    screen: ActiveScreenConfiguration,
    payment?: ApplicationInput['payment'],
    receiptId?: string | null,
) {
    switch (screen.screenId) {
        case SCREEN_IDS.registration:
            for (const section of screen.commonComponents)
                if (!Object.hasOwn(panelTitles, section.renderer))
                    throw Error('Unregistered registration renderer: ' + section.renderer);
            if (!screen.dynamicComponents.some((slot) => slot.id === 'coverage'))
                throw Error('Registration coverage required');
            return <RegistrationEntry configuration={screen} />;
        case SCREEN_IDS.confirmation:
            if (!payment) throw Error('Committed payment frequency required');
            return <ConfirmationEntry configuration={screen} payment={payment} />;
        case SCREEN_IDS.completion:
            if (!receiptId?.trim()) throw Error('Committed receipt required');
            return <CompletionEntry screenActions={screen.screenActions} />;
        default:
            throw Error('Unknown application screen');
    }
}

export function composeApplicationScreen(
    screen: ActiveScreenConfiguration,
    payment?: ApplicationInput['payment'],
    receiptId?: string | null,
) {
    const entry = screenEntry(screen, payment, receiptId);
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
