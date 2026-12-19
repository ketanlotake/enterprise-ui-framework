/**
 * The shared contract every business process implements (ADR-048). Nothing here knows a specific
 * process: stages, screens, the input model and the next-screen rules are type parameters that a
 * process supplies once, in its own folder, through `defineProcess`.
 */
export type ProcessStep<Stage extends string = string, Screen extends string = string> = Readonly<{
    stage: Stage;
    screen: Screen;
    label: string;
}>;
export type ProcessDefinition<
    Id extends string = string,
    Stage extends string = string,
    Screen extends string = string,
> = Readonly<{ id: Id; steps: readonly ProcessStep<Stage, Screen>[] }>;

/** One variant file: `definition/variants/<scope>.ts`. The file name is the scope. */
export type ProcessOperation<Screen extends string = string> = Readonly<{
    replace: Screen;
    with: Screen;
}>;
export type ProcessVariant<Id extends string = string, Screen extends string = string> = Readonly<{
    processId: Id;
    operations: readonly ProcessOperation<Screen>[];
}>;
export function defineProcessVariant<Id extends string, Screen extends string>(
    processId: Id,
    operations: readonly ProcessOperation<Screen>[],
): ProcessVariant<Id, Screen> {
    if (!operations.length) throw Error('Empty process variant');
    return Object.freeze({
        processId,
        operations: Object.freeze(operations.map((op) => Object.freeze({ ...op }))),
    });
}

/** Apply variants least specific first. Only a stage's screen can change; stages are fixed. */
export function applyProcessVariants<D extends ProcessDefinition>(
    base: D,
    variants: readonly ProcessVariant[],
    screens: readonly string[],
): D {
    let steps: readonly ProcessStep[] = base.steps;
    for (const variant of variants)
        for (const operation of variant.operations) {
            if (!screens.includes(operation.with))
                throw Error('Unknown ' + base.id + ' screen: ' + operation.with);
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
        : (Object.freeze({ id: base.id, steps: Object.freeze(steps) }) as D);
}

type StageOf<D extends ProcessDefinition> = D['steps'][number]['stage'];
type ScreenOf<D extends ProcessDefinition> = D['steps'][number]['screen'];

/** The screen that renders a stage in this process. */
export function processScreen<D extends ProcessDefinition>(
    processDefinition: D,
    stage: StageOf<D>,
): ScreenOf<D> {
    const step = processDefinition.steps.find((item) => item.stage === stage);
    if (!step) throw Error('Process has no stage ' + stage);
    return step.screen;
}
/** The stage a screen renders in this process. */
export function processStage<D extends ProcessDefinition>(
    processDefinition: D,
    screen: string,
): StageOf<D> {
    const step = processDefinition.steps.find((item) => item.screen === screen);
    if (!step) throw Error('Screen is not part of this process: ' + screen);
    return step.stage;
}

/** One entry of a screen action's next-screen list (ADR-045). */
export type FlowDestination<Screen extends string = string> = Readonly<{
    when?: string;
    to: Screen;
}>;
/** Next-screen lists of one screen's actions, as the browser holds them for the current screen. */
export type ScreenNext = Readonly<Record<string, readonly FlowDestination[]>>;
/** What a next-screen rule reads: the scope, the validated model and the committed receipt. */
export type FlowFacts = Readonly<{
    tenantId: string;
    productId: string;
    model?: Readonly<Record<string, unknown>>;
    receiptId?: string | null;
}>;
export type FlowRules = Readonly<Record<string, (facts: FlowFacts) => boolean>>;

/** Pick the first destination whose rule holds. The list must end with an unconditional entry. */
export function chooseDestination<Screen extends string = string>(
    destinations: readonly FlowDestination[] | undefined,
    facts: FlowFacts,
    rules: FlowRules,
): Screen {
    if (!destinations?.length) throw Error('Screen action has no next screen');
    for (const { when, to } of destinations) {
        if (when === undefined) return to as Screen;
        const rule = Object.hasOwn(rules, when) ? rules[when] : undefined;
        if (!rule) throw Error('Unknown next-screen rule: ' + when);
        if (rule(facts)) return to as Screen;
    }
    throw Error('No next screen matched');
}

/** Every screen an action can reach, for the backend's allowed list and for checks. */
export function possibleDestinations(destinations: readonly FlowDestination[] | undefined) {
    return [...new Set((destinations ?? []).map(({ to }) => to))].sort();
}

/**
 * Everything the shared process manager needs to know about one process. A process supplies it
 * once, in `app/processes/<process>/definition/registration.ts`; the manager, the service and
 * the transport read only this contract (ADR-048).
 */
export type ProcessRegistration<
    D extends ProcessDefinition = ProcessDefinition,
    Screen extends string = string,
    Permission extends string = string,
> = Readonly<{
    /** The base steps; a new instance starts at the first step. */
    definition: D;
    /** Every screen the process may render, in its base or in any scope variant. */
    screens: readonly Screen[];
    /** Scope variant loaders, generated from file names (ADR-041). */
    variants: Readonly<Record<string, () => Promise<{ default: ProcessVariant }>>>;
    /** The stage whose field constraints validate the data a step carries. */
    inputStage: D['steps'][number]['stage'];
    /** The permission that may advance the process. */
    permission: Permission;
    /** Named next-screen rules the process's screens may use in `when`. */
    rules: FlowRules;
    /** For each `<stage>.<ACTION>`, the stages its next-screen lists may lead to. */
    moves: Readonly<Record<string, readonly D['steps'][number]['stage'][]>>;
}>;

/** Check and freeze one process registration. */
export function defineProcess<
    D extends ProcessDefinition,
    Screen extends string,
    Permission extends string,
>(
    registration: ProcessRegistration<D, Screen, Permission>,
): ProcessRegistration<D, Screen, Permission> {
    const { definition, screens, inputStage, moves } = registration;
    if (!definition.steps.length) throw Error('Process has no steps: ' + definition.id);
    const stages = definition.steps.map((step) => step.stage);
    for (const step of definition.steps)
        if (!screens.includes(step.screen as Screen))
            throw Error('Unregistered ' + definition.id + ' screen: ' + step.screen);
    if (!stages.includes(inputStage)) throw Error('Unknown input stage: ' + inputStage);
    for (const [move, targets] of Object.entries(moves))
        if (!stages.includes(move.split('.')[0] ?? '') || !targets.every((t) => stages.includes(t)))
            throw Error('Unknown stage in ' + definition.id + ' move ' + move);
    return Object.freeze({
        ...registration,
        screens: Object.freeze([...screens]),
        moves: Object.freeze({ ...moves }),
    });
}
