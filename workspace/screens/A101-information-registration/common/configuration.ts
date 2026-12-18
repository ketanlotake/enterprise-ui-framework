import {
    configuredField,
    freezeDefinition,
    componentTreeIds,
    mergeComponentEvents,
    validateComponentEvents,
    type ComponentEventBinding,
    type ConfiguredComponent,
} from '#framework/configuration';

/** Common screen actions are data; the UI resolves their registered implementations. */
export const registrationActions = {
    START: { handler: 'initializeRegistration', loading: 'none' },
    NEXT: { handler: 'validateAndContinue', loading: 'button' },
    CLEAR: { handler: 'resetRegistration', loading: 'none' },
} as const;

/** Only the owning screen can name executable actions. The renderer owns event semantics. */
export const registrationComponentActionIds = ['USE_CONTRACTOR_NAME'] as const;
export const registrationComponentEvents = freezeDefinition([
    { componentId: 'action.useContractorName', event: 'onClick', action: 'USE_CONTRACTOR_NAME' },
] as const satisfies readonly ComponentEventBinding<
    (typeof registrationComponentActionIds)[number]
>[]);

export const registrationPanelFields = {
    contractor: [
        configuredField('name', { label: 'Full name', required: true, wide: true }),
        configuredField('email', { label: 'Email', required: true, input: 'email' }),
        configuredField('address', { label: 'Address', required: true }),
    ],
    insured: [
        configuredField('insuredPersonName', {
            label: 'Insured person name',
            required: true,
            button: {
                id: 'action.useContractorName',
                label: 'Use contractor name',
                placement: 'below',
            },
        }),
    ],
    agent: [configuredField('agentCode', { label: 'Agent code', required: true })],
    payment: [
        configuredField('payment', {
            label: 'Payment frequency',
            options: [
                ['monthly', 'Monthly'],
                ['annual', 'Annual'],
            ],
        }),
    ],
} as const;

/** Validate the exact active screen with the same allowlists in compiler and server composition. */
export function resolveRegistrationEvents(
    commonSections: readonly { id: string; children: readonly ConfiguredComponent[] }[],
    designNodes: readonly ConfiguredComponent[],
    scopedEvents: readonly ComponentEventBinding[],
) {
    const events = mergeComponentEvents([registrationComponentEvents, scopedEvents]);
    const commonNodes = commonSections.flatMap(({ children }) => children);
    const sectionIds = commonSections.map(({ id }) => id);
    const commonIds = [...componentTreeIds(commonNodes, events), ...sectionIds];
    const commonEvents = events.filter(({ componentId }) => commonIds.includes(componentId));
    const designEvents = events.filter(({ componentId }) => !commonIds.includes(componentId));
    validateComponentEvents(commonNodes, commonEvents, registrationComponentActionIds, sectionIds);
    validateComponentEvents(designNodes, designEvents, ['RESET_DESIGN', 'CALCULATE_PREMIUM']);
    return events;
}
