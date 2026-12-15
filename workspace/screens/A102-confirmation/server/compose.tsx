import 'server-only';
import type { ApplicationInput } from '@company/data-access';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import type { TemplateSection } from '@company/screen-templates';
import { panelTitles, type Panel } from '@workspace/application-sections';
import { ConfirmationEntry, ReviewPanel, ReviewDesign } from '@workspace/screen-confirmation';
import { prepareSections } from '@workspace/prepare-sections';

export function composeConfirmation(
    screen: ActiveScreenConfiguration,
    payment?: ApplicationInput['payment'],
) {
    if (!payment) throw Error('Committed payment frequency required');
    const sections: TemplateSection[] = screen.composition
        .filter(({ id }) => id !== 'coverage')
        .map(({ id, renderer }) => {
            if (Object.hasOwn(panelTitles, renderer)) {
                const panel = renderer as Panel;
                return { id, label: panelTitles[panel].title, node: <ReviewPanel panel={panel} /> };
            }
            if (id === 'section.productDesign')
                return { id, label: 'Product Design Details', node: <ReviewDesign /> };
            throw Error('Unregistered confirmation renderer: ' + renderer);
        });
    return {
        entry: (
            <ConfirmationEntry
                sections={prepareSections(
                    screen.screenId,
                    sections,
                    screen.template,
                    screen.components,
                )}
                payment={payment}
                summaryFields={screen.summaryFields}
            />
        ),
    };
}
