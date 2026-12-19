import 'server-only';
import type { ApplicationInput } from '@company/data-access';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import type { TemplateSection } from '@company/screen-templates';
import { panelTitles, type Panel } from '@workspace/application-sections';
import {
    RegistrationEntry,
    RegistrationPanel,
    RegistrationDesign,
} from '@workspace/screen-registration';
import { ConfirmationEntry, ReviewPanel, ReviewDesign } from '@workspace/screen-confirmation';
import { CompletionEntry } from '@workspace/screen-completion';
import { SCREEN_IDS } from '#workspace/screen-identities';

/** Server-selected and ordered React slots. Interactive islands receive only serializable props. */
export function composeApplicationScreen(
    screen: ActiveScreenConfiguration,
    payment?: ApplicationInput['payment'],
    receiptId?: string | null,
) {
    if (screen.screenId === SCREEN_IDS.completion) {
        if (!receiptId) throw Error('Committed receipt required');
        return <CompletionEntry />;
    }
    const registration = screen.screenId === SCREEN_IDS.registration;
    const sections: TemplateSection[] = screen.composition
        .filter(({ id }) => id !== 'coverage')
        .map(({ id, renderer }) => {
            if (Object.hasOwn(panelTitles, renderer)) {
                const panel = renderer as Panel;
                return {
                    id,
                    label: panelTitles[panel].title,
                    node: registration ? (
                        <RegistrationPanel panel={panel} />
                    ) : (
                        <ReviewPanel panel={panel} />
                    ),
                };
            }
            if (registration && id === 'section.productFields') {
                return {
                    id,
                    label: 'Product Design',
                    labelConfigId: 'section.productDesign',
                    node: <RegistrationDesign />,
                };
            }
            if (!registration && id === 'section.productDesign') {
                return { id, label: 'Product Design Details', node: <ReviewDesign /> };
            }
            throw Error('Unregistered screen renderer: ' + renderer);
        });
    if (registration) return <RegistrationEntry sections={sections} />;
    if (!payment) throw Error('Committed payment frequency required');
    return <ConfirmationEntry sections={sections} payment={payment} />;
}
