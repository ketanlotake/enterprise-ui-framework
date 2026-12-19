import {
    APPLICATION_SCREEN_IDS,
    SCREEN_IDS,
    type ApplicationScreenId,
} from '#app/screens/catalogue/identities.ts';

/**
 * The application process as data (ADR-042). Each stage has business meaning in the workflow
 * (registration validates, confirmation submits, completion holds the receipt); the screen that
 * renders a stage is data. The backend receives the same steps through the generated properties.
 */
export const APPLICATION_STAGES = ['registration', 'confirmation', 'completion'] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];
export type ProcessStep = Readonly<{
    stage: ApplicationStage;
    screen: ApplicationScreenId;
    label: string;
}>;
export type ApplicationProcess = Readonly<{ id: 'application'; steps: readonly ProcessStep[] }>;

export const applicationProcess: ApplicationProcess = Object.freeze({
    id: 'application',
    steps: Object.freeze([
        {
            stage: 'registration',
            screen: SCREEN_IDS.registration,
            label: 'Information Registration',
        },
        { stage: 'confirmation', screen: SCREEN_IDS.confirmation, label: 'Confirmation' },
        { stage: 'completion', screen: SCREEN_IDS.completion, label: 'Completion' },
    ] as const satisfies readonly ProcessStep[]),
});

/** One variant file: `definition/variants/<scope>.ts`. The file name is the scope. */
export type ProcessOperation = Readonly<{
    replace: ApplicationScreenId;
    with: ApplicationScreenId;
}>;
export type ProcessVariant = Readonly<{
    processId: 'application';
    operations: readonly ProcessOperation[];
}>;
export function defineProcessVariant(
    processId: 'application',
    operations: readonly ProcessOperation[],
): ProcessVariant {
    if (!operations.length) throw Error('Empty process variant');
    return Object.freeze({
        processId,
        operations: Object.freeze(operations.map((op) => Object.freeze({ ...op }))),
    });
}

/** Apply variants least specific first. Only a stage's screen can change; stages are fixed. */
export function applyProcessVariants(
    base: ApplicationProcess,
    variants: readonly ProcessVariant[],
): ApplicationProcess {
    let steps = base.steps;
    for (const variant of variants)
        for (const operation of variant.operations) {
            if (!APPLICATION_SCREEN_IDS.includes(operation.with))
                throw Error('Unknown application screen: ' + operation.with);
            const index = steps.findIndex((step) => step.screen === operation.replace);
            if (index < 0) throw Error('Process has no step ' + operation.replace);
            if (steps.some((step) => step.screen === operation.with))
                throw Error('Process already uses ' + operation.with);
            steps = steps.map((step, i) =>
                i === index ? { ...step, screen: operation.with } : step,
            );
        }
    return steps === base.steps
        ? base
        : Object.freeze({ id: base.id, steps: Object.freeze(steps) });
}

/** The screen that renders a stage in this process. */
export function processScreen(
    processDefinition: ApplicationProcess,
    stage: ApplicationStage,
): ApplicationScreenId {
    const step = processDefinition.steps.find((item) => item.stage === stage);
    if (!step) throw Error('Process has no stage ' + stage);
    return step.screen;
}
/** The stage a screen renders in this process. */
export function processStage(
    processDefinition: ApplicationProcess,
    screen: string,
): ApplicationStage {
    const step = processDefinition.steps.find((item) => item.screen === screen);
    if (!step) throw Error('Screen is not part of this process: ' + screen);
    return step.stage;
}
