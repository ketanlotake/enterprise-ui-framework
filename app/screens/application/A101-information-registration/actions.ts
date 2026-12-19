import {
    freezeDefinition,
    componentTreeIds,
    mergeComponentEvents,
    validateComponentEvents,
    type ComponentEventBinding,
    type ConfiguredComponent,
} from '#framework/configuration/index.ts';

/** Common screen actions are data; the UI resolves their registered implementations. `next`
 * lists where an action can go, first matching rule wins (ADR-045). */
export const registrationActions = {
    START: { handler: 'initializeRegistration', loading: 'none' },
    NEXT: { handler: 'validateAndContinue', loading: 'button', next: [{ to: 'A102' }] },
    CLEAR: { handler: 'resetRegistration', loading: 'none' },
} as const;

/** Only the owning screen can name executable actions. The renderer owns event semantics. */
const registrationComponentActionIds = ['USE_CONTRACTOR_NAME'] as const;
const registrationComponentEvents = freezeDefinition([
    { componentId: 'action.useContractorName', event: 'onClick', action: 'USE_CONTRACTOR_NAME' },
] as const satisfies readonly ComponentEventBinding<
    (typeof registrationComponentActionIds)[number]
>[]);

/** Product-design actions are bound only when their component tree is selected. */
const lifeComponentActionIds = ['RESET_DESIGN', 'CALCULATE_PREMIUM'] as const;
export const lifeComponentEvents = freezeDefinition([
    { componentId: 'action.resetDesign', event: 'onClick', action: 'RESET_DESIGN' },
    {
        componentId: 'action.calculatePremium',
        event: 'onClick',
        action: 'CALCULATE_PREMIUM',
    },
] as const satisfies readonly ComponentEventBinding<(typeof lifeComponentActionIds)[number]>[]);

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
    validateComponentEvents(designNodes, designEvents, lifeComponentActionIds);
    return events;
}
