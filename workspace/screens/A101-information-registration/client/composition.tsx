'use client';
import { useWatch, type Control } from 'react-hook-form';
import { createContext, useContext } from 'react';
import type { ConfiguredComponent } from '@framework/configuration';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { prepareSections } from '@workspace/prepare-sections';
import type { ScreenActionBinding } from '@company/screen-engine';
import { type AppContext } from '@workspace/scope';
import { Box, Stack } from '@mui/material';
import { WorkflowSection, PolicyCard, ConfiguredFormTree } from '@company/screen-templates';
import type { RegistrationInput, ApplicationVariant } from '@workspace/application-model';
import { panelTitles, type Panel } from '@workspace/application-sections';
import type { ApplicationInput } from '@company/data-access';

const RegistrationContext = createContext<{
    input: RegistrationInput;
    workspace: AppContext;
} | null>(null);
export const RegistrationProvider = RegistrationContext.Provider;
function useRegistrationContext() {
    const value = useContext(RegistrationContext);
    if (!value) throw Error('Registration provider required');
    return value;
}

/** The resolved screen definition selects the panel; the client owns rendering and interaction. */
export function RegistrationPanel({
    panel,
    nodes,
}: {
    panel: Panel;
    nodes: readonly ConfiguredComponent[];
}) {
    const { input } = useRegistrationContext();
    const { variant, panels, togglePanel } = input;
    const Fields = variant.panelExtensions?.[panel]?.Fields;
    return (
        <WorkflowSection
            configId={'section.' + panel}
            {...panelTitles[panel]}
            open={panels[panel]}
            onToggle={() => togglePanel(panel)}
        >
            <Box
                sx={{
                    display: 'grid',
                    gridTemplateColumns:
                        panel === 'contractor'
                            ? { xs: '1fr', sm: 'minmax(0,1fr) minmax(0,1fr)' }
                            : '1fr',
                    gap: 2,
                }}
            >
                <ConfiguredFormTree nodes={nodes} />
            </Box>
            {Fields && <Fields />}
        </WorkflowSection>
    );
}

export function RegistrationDesign({
    presentation,
    nodes,
}: Pick<ActiveScreenConfiguration, 'presentation'> & {
    nodes: readonly ConfiguredComponent[];
}) {
    const registration = useRegistrationContext();
    const design = registration.input.variant.design?.input;
    if (!design) throw Error('Product design required');
    return (
        <design.Component
            workspace={registration.workspace}
            presentation={presentation}
            nodes={nodes}
        />
    );
}

type RegistrationSectionDefinition = ActiveScreenConfiguration['composition'][number] & {
    position: number;
    children: readonly ConfiguredComponent[];
};

/** Data-only boundary; no React elements are transported in the component tree. */
export type RegistrationConfiguration = Pick<
    ActiveScreenConfiguration,
    'screenId' | 'template' | 'components'
> & {
    rules?: ActiveScreenConfiguration['presentation'];
    commonComponents: readonly RegistrationSectionDefinition[];
    dynamicComponents: readonly RegistrationSectionDefinition[];
    screenActions: Readonly<{
        START: ScreenActionBinding<'noInitialization'>;
        NEXT: ScreenActionBinding<'validateAndContinue'>;
        CLEAR: ScreenActionBinding<'resetRegistration'>;
    }>;
};

/** Assemble the active screen using registered components and stable slot IDs. */
export function renderRegistrationSections(configuration: RegistrationConfiguration) {
    const sections = [...configuration.commonComponents, ...configuration.dynamicComponents]
        .filter(({ id }) => id !== 'coverage')
        .sort((a, b) => a.position - b.position)
        .map(({ id, renderer, children }) => {
            if (Object.hasOwn(panelTitles, renderer)) {
                const panel = renderer as Panel;
                return {
                    id,
                    label: panelTitles[panel].title,
                    node: <RegistrationPanel panel={panel} nodes={children} />,
                };
            }
            if (id === 'section.productFields') {
                return {
                    id,
                    label: 'Product Design',
                    labelConfigId: 'section.productDesign',
                    node: (
                        <RegistrationDesign presentation={configuration.rules} nodes={children} />
                    ),
                };
            }
            throw Error('Unregistered registration renderer: ' + renderer);
        });
    return prepareSections(
        configuration.screenId,
        sections,
        configuration.template,
        configuration.components,
    );
}

/** Only this card subscribes to the coverage field; typing in other sections does not update it. */
export function RegistrationCoverage({
    control,
    variant,
}: {
    control: Control<ApplicationInput>;
    variant: ApplicationVariant;
}) {
    const coverage = useWatch({ control, name: 'coverage' });
    const { Coverage, Extra } = variant;
    return (
        <PolicyCard
            title={variant.title}
            subtitle={variant.coverageTitle}
            valueLabel="Selected coverage"
            value={coverage ? variant.coverageLabel(coverage) : 'Not selected'}
        >
            <Stack spacing={2}>
                <Coverage options={variant.coverageOptions} />
                {Extra && <Extra />}
            </Stack>
        </PolicyCard>
    );
}
