import {
    APPLICATION_SCREEN_IDS,
    SCREEN_IDS,
    type ApplicationScreenId,
} from '#app/screens/catalogue/identities.ts';

/**
 * The application journey as data (ADR-042). Each stage has business meaning in the workflow
 * (registration validates, confirmation submits, completion holds the receipt); the screen that
 * renders a stage is data. The backend receives the same steps through the generated properties.
 */
export const APPLICATION_STAGES = ['registration', 'confirmation', 'completion'] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];
export type JourneyStep = Readonly<{
    stage: ApplicationStage;
    screen: ApplicationScreenId;
    label: string;
}>;
export type ApplicationJourney = Readonly<{ id: 'application'; steps: readonly JourneyStep[] }>;

export const applicationJourney: ApplicationJourney = Object.freeze({
    id: 'application',
    steps: Object.freeze([
        {
            stage: 'registration',
            screen: SCREEN_IDS.registration,
            label: 'Information Registration',
        },
        { stage: 'confirmation', screen: SCREEN_IDS.confirmation, label: 'Confirmation' },
        { stage: 'completion', screen: SCREEN_IDS.completion, label: 'Completion' },
    ] as const satisfies readonly JourneyStep[]),
});

/** One variant file: `definition/variants/<scope>.ts`. The file name is the scope. */
export type JourneyOperation = Readonly<{
    replace: ApplicationScreenId;
    with: ApplicationScreenId;
}>;
export type JourneyVariant = Readonly<{
    journeyId: 'application';
    operations: readonly JourneyOperation[];
}>;
export function defineJourneyVariant(
    journeyId: 'application',
    operations: readonly JourneyOperation[],
): JourneyVariant {
    if (!operations.length) throw Error('Empty journey variant');
    return Object.freeze({
        journeyId,
        operations: Object.freeze(operations.map((op) => Object.freeze({ ...op }))),
    });
}

/** Apply variants least specific first. Only a stage's screen can change; stages are fixed. */
export function applyJourneyVariants(
    base: ApplicationJourney,
    variants: readonly JourneyVariant[],
): ApplicationJourney {
    let steps = base.steps;
    for (const variant of variants)
        for (const operation of variant.operations) {
            if (!APPLICATION_SCREEN_IDS.includes(operation.with))
                throw Error('Unknown application screen: ' + operation.with);
            const index = steps.findIndex((step) => step.screen === operation.replace);
            if (index < 0) throw Error('Journey has no step ' + operation.replace);
            if (steps.some((step) => step.screen === operation.with))
                throw Error('Journey already uses ' + operation.with);
            steps = steps.map((step, i) =>
                i === index ? { ...step, screen: operation.with } : step,
            );
        }
    return steps === base.steps
        ? base
        : Object.freeze({ id: base.id, steps: Object.freeze(steps) });
}

/** The screen that renders a stage in this journey. */
export function journeyScreen(
    journey: ApplicationJourney,
    stage: ApplicationStage,
): ApplicationScreenId {
    const step = journey.steps.find((item) => item.stage === stage);
    if (!step) throw Error('Journey has no stage ' + stage);
    return step.screen;
}
/** The stage a screen renders in this journey. */
export function journeyStage(journey: ApplicationJourney, screen: string): ApplicationStage {
    const step = journey.steps.find((item) => item.screen === screen);
    if (!step) throw Error('Screen is not part of this journey: ' + screen);
    return step.stage;
}
