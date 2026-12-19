import { screenMetadata } from '#app/screens/catalogue/catalogue.server.ts';
import type {
    FlowDestination,
    ProcessDefinition,
    ScreenNext,
} from '#framework/configuration/index.ts';
import { loadScreenRules } from './scope-rules.ts';

type Scope = Readonly<{ tenantId: string; productId: string }>;

type Actions = Readonly<Record<string, { handler: string; next?: readonly FlowDestination[] }>>;
type Overrides = readonly Readonly<{
    apply: { next?: Readonly<Record<string, readonly FlowDestination[]>> };
}>[];

/** Metadata defaults, then each matching override (least specific first) that sets `next` for an
 * action replaces that action's whole list; the most specific scope wins (ADR-045). */
export function mergeScreenFlow(screenId: string, actions: Actions, overrides: Overrides) {
    const flow: Record<string, readonly FlowDestination[]> = {};
    for (const [action, binding] of Object.entries(actions))
        if (binding.next) flow[action] = binding.next;
    for (const rule of overrides)
        for (const [action, next] of Object.entries(rule.apply.next ?? {})) {
            if (!Object.hasOwn(actions, action))
                throw Error('Unknown screen action in next override: ' + screenId + '.' + action);
            flow[action] = next;
        }
    return Object.freeze(
        Object.fromEntries(
            Object.entries(flow).map(([action, next]) => [
                action,
                Object.freeze(next.map((entry) => Object.freeze({ ...entry }))),
            ]),
        ),
    ) as Readonly<Record<string, readonly FlowDestination[]>>;
}

/** Next-screen lists of one screen's actions for one scope. */
export async function resolveScreenFlow(
    scope: Scope,
    ancestry: readonly string[],
    screenId: keyof typeof screenMetadata,
) {
    const actions: Actions = screenMetadata[screenId].screenActions;
    return mergeScreenFlow(screenId, actions, await loadScreenRules(screenId, scope, ancestry));
}

/** Resolved destinations for every screen and action of one process in one scope. */
export type ProcessFlow = Readonly<Partial<Record<string, ScreenNext>>>;

/** The flow of every screen in the scope's process; small and serializable. */
export async function resolveProcessFlow(
    scope: Scope,
    ancestry: readonly string[],
    processDefinition: ProcessDefinition<string, string, keyof typeof screenMetadata>,
): Promise<ProcessFlow> {
    const entries = await Promise.all(
        processDefinition.steps.map(
            async ({ screen }) =>
                [screen, await resolveScreenFlow(scope, ancestry, screen)] as const,
        ),
    );
    return Object.freeze(Object.fromEntries(entries));
}
