'use client';
import type { ComponentType } from 'react';
import { ConditionalPresentation, ConfiguredOrder } from '#framework/design-system/index.tsx';
import type {
    ComposedSection,
    ConditionalPresentationSpec,
    PresentationScope,
} from '#framework/configuration/index.ts';

/** Renderers are explicit, client-owned React components. They can use the same actions and hooks as any other component. */
export type SharedComponentRenderer<Facts> = ComponentType<{
    configId: string;
    facts: Readonly<Facts>;
}>;
export function SharedComponents<Facts>({
    components,
    renderers,
    facts,
    scope,
    ancestry,
    presentation,
}: {
    components: readonly ComposedSection[];
    renderers: Readonly<Record<string, SharedComponentRenderer<Facts>>>;
    facts: Readonly<Facts>;
    scope: PresentationScope;
    ancestry: readonly string[];
    presentation?: ConditionalPresentationSpec<Facts>;
}) {
    if (!components.length) return null;
    const region = (
        <ConfiguredOrder
            items={components.map(({ id, renderer }) => {
                const Renderer = Object.hasOwn(renderers, renderer)
                    ? renderers[renderer]
                    : undefined;
                if (!Renderer) throw Error('Unregistered shared renderer: ' + renderer);
                return { id, optional: true, node: <Renderer configId={id} facts={facts} /> };
            })}
        />
    );
    return presentation ? (
        <ConditionalPresentation
            scope={scope}
            ancestry={ancestry}
            facts={facts}
            spec={presentation}
        >
            {region}
        </ConditionalPresentation>
    ) : (
        region
    );
}
