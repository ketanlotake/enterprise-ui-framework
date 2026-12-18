'use client';
import { useWatch, type Control } from 'react-hook-form';
import { createContext, useContext } from 'react';
import type { ConfiguredComponent } from '@framework/configuration';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { prepareSections } from '@workspace/prepare-sections';
import { updateFormModel, type ScreenActionBinding } from '@company/screen-engine';
import { type AppContext } from '@workspace/scope';
import { Box, Stack } from '@mui/material';
import { useComponentPresentation } from '@company/design-system';
import {
    WorkflowSection,
    PolicyCard,
    ConfiguredFormTree,
    ConfiguredSummary,
} from '@company/screen-templates';
import {
    premiumCalculationKey,
    useWorkflowSession,
    type RegistrationInput,
    type ApplicationVariant,
} from '@workspace/application-model';
import { SCREEN_IDS } from '#workspace/screen-identities';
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

/** The explicit copy action reads and updates the same form across independently rendered panels. */
function InsuredFields({ nodes }: { nodes: readonly ConfiguredComponent[] }) {
    const {
        input: { methods },
    } = useRegistrationContext();
    const name = useWatch({ control: methods.control, name: 'name', exact: true });
    const presentation = useComponentPresentation('field.insuredPersonName');
    const target = nodes.find((node) => node.type === 'field' && node.name === 'insuredPersonName');
    const canCopy = Boolean(
        name?.trim() &&
        target?.type === 'field' &&
        !target.disabled &&
        !presentation?.disabled &&
        !presentation?.readOnly,
    );
    return (
        <ConfiguredFormTree
            nodes={nodes}
            disabledActions={canCopy ? [] : ['USE_CONTRACTOR_NAME']}
            runAction={(action) => {
                if (action !== 'USE_CONTRACTOR_NAME') throw Error('Unregistered insured action');
                if (!canCopy) return;
                void updateFormModel(methods, (get, set) => {
                    const contractor = get('name');
                    if (contractor.trim()) set('insuredPersonName', contractor);
                });
            }}
        />
    );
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
                {panel === 'insured' ? (
                    <InsuredFields nodes={nodes} />
                ) : (
                    <ConfiguredFormTree nodes={nodes} />
                )}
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
    summaryFields?: ActiveScreenConfiguration['summaryFields'];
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
        START: ScreenActionBinding<'initializeRegistration'>;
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
    summaryFields,
}: {
    control: Control<ApplicationInput>;
    variant: ApplicationVariant;
    summaryFields?: ActiveScreenConfiguration['summaryFields'];
}) {
    const coverage = useWatch({ control, name: 'coverage' });
    const { input } = useRegistrationContext();
    const { premiumCalculation, calculatePremium } = useWorkflowSession(SCREEN_IDS.registration);
    const calculation =
        premiumCalculation?.inputKey &&
        premiumCalculation.inputKey !== premiumCalculationKey(input.methods.getValues())
            ? undefined
            : premiumCalculation;
    const { Coverage, Extra } = variant;
    return (
        <Stack spacing={2}>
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
            {!!summaryFields?.length && (
                <ConfiguredSummary
                    title="Policy"
                    fields={summaryFields}
                    data={calculation?.status === 'ready' ? calculation.result : undefined}
                    message={
                        calculation?.status === 'loading'
                            ? 'Calculating premium…'
                            : calculation?.status === 'error'
                              ? 'Calculation could not be completed. Check inputs and try again.'
                              : calculation?.status === 'ready'
                                ? 'Calculation completed.'
                                : calculatePremium
                                  ? 'Calculate premium to view policy details.'
                                  : 'Premium calculation is not connected.'
                    }
                />
            )}
        </Stack>
    );
}
