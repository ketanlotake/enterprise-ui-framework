import 'server-only';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { panelTitles } from '@workspace/application-sections';
import { RegistrationEntry, type RegistrationConfiguration } from '@workspace/screen-registration';
import { registrationActions, resolveRegistrationEvents } from '#workspace/registration-actions';
import { registrationCommonComponents } from '#workspace/registration-components';
import { selectDeclarativePresentation } from '@framework/configuration';

/** Transport only validated section descriptors; React composition belongs to the client. */
export function composeRegistration(screen: ActiveScreenConfiguration) {
    const commonComponents: RegistrationConfiguration['commonComponents'][number][] = [];
    const dynamicComponents: RegistrationConfiguration['dynamicComponents'][number][] = [];
    for (const [position, section] of screen.composition.entries()) {
        if (Object.hasOwn(panelTitles, section.renderer)) {
            const panel = section.renderer as keyof typeof registrationCommonComponents;
            const { children } = registrationCommonComponents[panel];
            commonComponents.push({ ...section, position, children });
        } else if (section.id === 'section.productFields') {
            dynamicComponents.push({ ...section, position, children: screen.formComponents ?? [] });
        } else if (section.id === 'coverage') {
            dynamicComponents.push({
                ...section,
                position,
                children: [],
                ...(screen.summaryFields ? { summaryFields: screen.summaryFields } : {}),
            });
        } else throw Error('Unregistered registration renderer: ' + section.renderer);
    }
    const events = resolveRegistrationEvents(
        commonComponents,
        dynamicComponents.flatMap(({ children }) => children),
        screen.events ?? [],
    );
    const presentation = selectDeclarativePresentation(
        screen.presentation,
        (id) => !id.startsWith('shared.'),
    );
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
                    rules: { presentation, events },
                    commonComponents,
                    dynamicComponents,
                    screenActions: registrationActions,
                }}
            />
        ),
    };
}
