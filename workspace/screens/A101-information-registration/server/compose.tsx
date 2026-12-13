import 'server-only';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import type { TemplateSection } from '@company/screen-templates';
import { panelTitles, type Panel } from '@workspace/application-sections';
import {
    RegistrationEntry,
    RegistrationPanel,
    RegistrationDesign,
} from '@workspace/screen-registration';
import { prepareSections } from '@workspace/prepare-sections';

export function composeRegistration(screen: ActiveScreenConfiguration) {
    const sections: TemplateSection[] = screen.composition
        .filter(({ id }) => id !== 'coverage')
        .map(({ id, renderer }) => {
            if (Object.hasOwn(panelTitles, renderer)) {
                const panel = renderer as Panel;
                return {
                    id,
                    label: panelTitles[panel].title,
                    node: <RegistrationPanel panel={panel} />,
                };
            }
            if (id === 'section.productFields') {
                return {
                    id,
                    label: 'Product Design',
                    labelConfigId: 'section.productDesign',
                    node: <RegistrationDesign />,
                };
            }
            throw Error('Unregistered registration renderer: ' + renderer);
        });
    const coverageRenderer = screen.composition.find(({ id }) => id === 'coverage')?.renderer;
    if (!coverageRenderer) throw Error('Registration coverage required');
    return {
        coverageRenderer,
        entry: (
            <RegistrationEntry
                sections={prepareSections(
                    screen.screenId,
                    sections,
                    screen.template,
                    screen.components,
                )}
            />
        ),
    };
}
