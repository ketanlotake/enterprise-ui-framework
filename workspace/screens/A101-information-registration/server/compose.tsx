import 'server-only';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { panelTitles } from '@workspace/application-sections';
import { RegistrationEntry, type RegistrationConfiguration } from '@workspace/screen-registration';
import { registrationActions } from '#workspace/screen-metadata';

/** Transport only validated section descriptors; React composition belongs to the client. */
export function composeRegistration(screen: ActiveScreenConfiguration) {
    const commonComponents: RegistrationConfiguration['commonComponents'][number][] = [];
    const dynamicComponents: RegistrationConfiguration['dynamicComponents'][number][] = [];
    for (const [position, section] of screen.composition.entries()) {
        if (section.id === 'coverage') continue;
        const component = { ...section, position };
        if (Object.hasOwn(panelTitles, section.renderer)) commonComponents.push(component);
        else if (section.id === 'section.productFields') dynamicComponents.push(component);
        else throw Error('Unregistered registration renderer: ' + section.renderer);
    }
    const coverageRenderer = screen.composition.find(({ id }) => id === 'coverage')?.renderer;
    if (!coverageRenderer) throw Error('Registration coverage required');
    return {
        coverageRenderer,
        entry: (
            <RegistrationEntry
                configuration={{
                    screenId: screen.screenId,
                    template: screen.template,
                    components: screen.components,
                    presentation: screen.presentation,
                    commonComponents,
                    dynamicComponents,
                    screenActions: registrationActions,
                }}
            />
        ),
    };
}
