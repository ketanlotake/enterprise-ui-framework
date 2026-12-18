'use client';
import { useWatch, type Control } from 'react-hook-form';
import { createContext, useContext } from 'react';
import {
    componentTreeIds,
    type ComponentEvent,
    type ComponentEventBinding,
    type ConfiguredComponent,
} from '@framework/configuration';
import type { ActiveScreenConfiguration } from '@workspace/configuration-types';
import { prepareSections } from '@workspace/prepare-sections';
import type { ScreenActionBinding } from '@company/screen-engine';
import { useRegistrationComponentActions } from './actions';
import { type AppContext } from '@workspace/scope';
import { Alert, Box, Stack } from '@mui/material';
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

/** Copy eligibility depends on live source data, not on a permanently linked field. */
function InsuredFields({
    nodes,
    events,
    runAction,
    busy,
    editable,
}: {
    nodes: readonly ConfiguredComponent[];
    events?: readonly ComponentEventBinding[];
    runAction: (id: string, event: ComponentEvent) => void;
    busy: boolean;
    editable: boolean;
}) {
    const {
        input: { methods },
    } = useRegistrationContext();
    const name = useWatch({ control: methods.control, name: 'name', exact: true });
    return (
        <ConfiguredFormTree
            nodes={nodes}
            events={events}
            disabledActions={busy || !editable || !name?.trim() ? ['USE_CONTRACTOR_NAME'] : []}
            runAction={runAction}
        />
    );
}

/** The resolved screen definition selects the panel; the client owns rendering and interaction. */
export function RegistrationPanel({
    panel,
    nodes,
    events,
}: {
    panel: Panel;
    nodes: readonly ConfiguredComponent[];
    events?: readonly ComponentEventBinding[];
}) {
    const { input } = useRegistrationContext();
    const { variant, panels, togglePanel } = input;
    const Fields = variant.panelExtensions?.[panel]?.Fields;
    const target = nodes.find((node) => node.type === 'field' && node.name === 'insuredPersonName');
    const presentation = useComponentPresentation(target?.id);
    const editable =
        target?.type === 'field' &&
        !target.disabled &&
        !presentation?.disabled &&
        !presentation?.readOnly;
    const actions = useRegistrationComponentActions(input.methods, editable);
    const runAction = (id: string) => {
        if (id !== 'USE_CONTRACTOR_NAME')
            throw Error('Unregistered registration event action: ' + id);
        void actions.run(id);
    };
    const disabledActions = actions.busy ? ['USE_CONTRACTOR_NAME'] : [];

    return (
        <WorkflowSection
            configId={'section.' + panel}
            {...panelTitles[panel]}
            open={panels[panel]}
            onToggle={() => togglePanel(panel)}
            events={events}
            runAction={runAction}
            disabledActions={disabledActions}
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
                    <InsuredFields
                        nodes={nodes}
                        events={events}
                        runAction={runAction}
                        editable={editable}
                        busy={actions.busy}
                    />
                ) : (
                    <ConfiguredFormTree
                        nodes={nodes}
                        events={events}
                        runAction={runAction}
                        disabledActions={disabledActions}
                    />
                )}
            </Box>
            {actions.state.status === 'error' && (
                <Alert severity="error">Could not complete the action. Please try again.</Alert>
            )}
            {Fields && <Fields />}
        </WorkflowSection>
    );
}

export function RegistrationDesign({
    presentation,
    nodes,
    events,
}: Pick<ActiveScreenConfiguration, 'presentation'> & {
    nodes: readonly ConfiguredComponent[];
    events?: readonly ComponentEventBinding[];
}) {
    const registration = useRegistrationContext();
    const design = registration.input.variant.design?.input;
    if (!design) throw Error('Product design required');
    return (
        <design.Component
            workspace={registration.workspace}
            presentation={presentation}
            nodes={nodes}
            events={events}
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
    rules?: Readonly<{
        presentation?: ActiveScreenConfiguration['presentation'];
        events?: readonly ComponentEventBinding[];
    }>;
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
                const events = configuration.rules?.events;
                const ids = componentTreeIds(children, events);
                const panelEvents = events?.filter(
                    ({ componentId }) => componentId === id || ids.includes(componentId),
                );
                const panel = renderer as Panel;
                return {
                    id,
                    label: panelTitles[panel].title,
                    node: <RegistrationPanel panel={panel} nodes={children} events={panelEvents} />,
                };
            }
            if (id === 'section.productFields') {
                const events = configuration.rules?.events;
                const ids = componentTreeIds(children, events);
                const designEvents = events?.filter(({ componentId }) => ids.includes(componentId));
                return {
                    id,
                    label: 'Product Design',
                    labelConfigId: 'section.productDesign',
                    node: (
                        <RegistrationDesign
                            presentation={configuration.rules?.presentation}
                            nodes={children}
                            events={designEvents}
                        />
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
