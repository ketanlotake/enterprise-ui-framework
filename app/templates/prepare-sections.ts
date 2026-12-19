import {
    orderTemplateSections,
    type ResolvedTemplate,
    type ResolvedPresentation,
    type ConfiguredComponent,
} from '#framework/configuration/index.ts';
import type { TemplateSection } from './layouts';

type Section = {
    id: string;
    position: number;
    children?: readonly ConfiguredComponent[];
} & ResolvedPresentation;

function groupLabel(nodes: readonly ConfiguredComponent[], id: string): string | undefined {
    for (const node of nodes) {
        if (node.id === id) return node.presentation?.label;
        if (node.type === 'group') {
            const label = groupLabel(node.children, id);
            if (label !== undefined) return label;
        }
    }
}

// Dedicated slots (such as a sidebar) are rendered separately by the owning screen.
export function prepareSections<T extends Section>(
    {
        commonComponents,
        dynamicComponents,
        template,
    }: {
        commonComponents: readonly T[];
        dynamicComponents: readonly T[];
        template: ResolvedTemplate;
    },
    dedicatedSlot: string,
    render: (section: T) => TemplateSection,
): TemplateSection[] {
    const source = [...commonComponents, ...dynamicComponents]
        .filter(({ id }) => id !== dedicatedSlot)
        .sort((a, b) => a.position - b.position);
    const sections = source.map((descriptor) => {
        const section = render(descriptor);
        return {
            ...section,
            label:
                descriptor.presentation?.label ??
                (section.labelConfigId
                    ? groupLabel(descriptor.children ?? [], section.labelConfigId)
                    : undefined) ??
                section.label,
        };
    });
    return orderTemplateSections(
        sections,
        template.sectionOrder,
        (id) => source.find((section) => section.id === id)?.presentation?.order,
    );
}
