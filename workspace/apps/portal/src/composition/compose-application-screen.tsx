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
import { ApplicationScreenView } from '@company/application';
import { orderTemplateSections } from '@framework/configuration';
import type { ReactNode } from 'react';
import { SCREEN_IDS } from '#workspace/screen-identities';

/** Server-selected and ordered React slots. Interactive islands receive only serializable props. */
export function composeApplicationScreen(
    screen: ActiveScreenConfiguration,
    payment?: ApplicationInput['payment'],
    receiptId?: string | null,
) {
    const wrap = (children: ReactNode, coverageRenderer?: string) => (
        <ApplicationScreenView
            screenId={screen.screenId}
            template={{ ...screen.template, sectionOrder: [] }}
            components={screen.components}
            coverageRenderer={coverageRenderer}
        >
            {children}
        </ApplicationScreenView>
    );
    if (screen.screenId === SCREEN_IDS.completion) {
        if (!receiptId) throw Error('Committed receipt required');
        return wrap(<CompletionEntry />);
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
    const ordered = orderTemplateSections(
        sections,
        screen.template.sectionOrder,
        (id) => screen.components[screen.screenId + '.' + id]?.order,
    ).map((section) => ({
        ...section,
        label:
            screen.components[screen.screenId + '.' + section.id]?.label ??
            (section.labelConfigId
                ? screen.components[screen.screenId + '.' + section.labelConfigId]?.label
                : undefined) ??
            section.label,
    }));
    if (registration) {
        const renderer = screen.composition.find(({ id }) => id === 'coverage')?.renderer;
        if (!renderer) throw Error('Registration coverage required');
        return wrap(<RegistrationEntry sections={ordered} />, renderer);
    }
    if (!payment) throw Error('Committed payment frequency required');
    return wrap(<ConfirmationEntry sections={ordered} payment={payment} />);
}
