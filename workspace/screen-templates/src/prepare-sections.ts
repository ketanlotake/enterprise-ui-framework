import {
    orderTemplateSections,
    type ComponentConfiguration,
    type ResolvedTemplate,
} from '@framework/configuration';
import type { TemplateSection } from './layouts';

// Dedicated slots (such as a sidebar) are rendered separately by the owning screen.
export function prepareSections<T extends { id: string; position: number }>(
    {
        screenId,
        commonComponents,
        dynamicComponents,
        template,
        components,
    }: {
        screenId: string;
        commonComponents: readonly T[];
        dynamicComponents: readonly T[];
        template: ResolvedTemplate;
        components: ComponentConfiguration;
    },
    dedicatedSlot: string,
    render: (section: T) => TemplateSection,
): TemplateSection[] {
    const sections = [...commonComponents, ...dynamicComponents]
        .filter(({ id }) => id !== dedicatedSlot)
        .sort((a, b) => a.position - b.position)
        .map(render);
    return orderTemplateSections(
        sections,
        template.sectionOrder,
        (id) => components[screenId + '.' + id]?.order,
    ).map((section) => ({
        ...section,
        label:
            components[screenId + '.' + section.id]?.label ??
            (section.labelConfigId
                ? components[screenId + '.' + section.labelConfigId]?.label
                : undefined) ??
            section.label,
    }));
}
